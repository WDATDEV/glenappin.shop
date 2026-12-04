import "dotenv/config";

import { createClient } from "next-sanity";
import { Prisma } from "../src/generated/prisma/client";

import { prisma } from "../src/lib/db";
import { dedupeSlug, slugFor } from "../src/lib/sync/slug";

const samples = [
  {
    sku: "TEE-RED-M",
    name: "T-shirt",
    type: "STOCK",
    uom: "EA",
    category: "Clothing / T-shirts",
    attributes: { Size: "M", Colour: "Red" },
    description: "Organic cotton T-shirt.",
    variantGroup: "TEE",
  },
  {
    sku: "FLASK-500",
    name: "Insulated flask",
    type: "STOCK",
    uom: "EA",
    category: "Gifts",
    attributes: null,
    description: "500ml insulated flask.",
    variantGroup: null,
  },
  {
    sku: "GIFT-WRAP",
    name: "Gift wrap",
    type: "NON_STOCK",
    uom: "EA",
    category: "Gifts",
    attributes: null,
    description: "Plain gift wrap.",
    variantGroup: null,
  },
] as const;

const placeholderPng = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC",
  "base64",
);

async function ensureSampleProducts(): Promise<void> {
  const count = await prisma.product.count();
  if (count > 0) return;

  const taken = new Map<string, string>();
  for (const sample of samples) {
    const slug = dedupeSlug(
      slugFor(sample.name, sample.attributes ? { ...sample.attributes } : null),
      sample.sku,
      taken,
    );
    taken.set(slug, sample.sku);
    await prisma.product.create({
      data: {
        sku: sample.sku,
        name: sample.name,
        type: sample.type,
        uom: sample.uom,
        category: sample.category,
        attributes: sample.attributes ?? Prisma.DbNull,
        description: sample.description,
        status: "ACTIVE",
        slug: { create: { slug } },
      },
    });
  }
  console.log(`Inserted ${samples.length} sample products into Postgres.`);
}

function documentId(sku: string): string {
  return `productContent.${sku.replace(/[^A-Za-z0-9._-]/g, "-")}`;
}

function paragraph(text: string) {
  return {
    _type: "block",
    _key: "intro",
    style: "normal",
    markDefs: [],
    children: [{ _type: "span", _key: "text", text, marks: [] }],
  };
}

async function main(): Promise<void> {
  const projectId = process.env.SANITY_PROJECT_ID;
  const dataset = process.env.SANITY_DATASET;
  const token = process.env.SANITY_WRITE_TOKEN;
  if (!projectId || !dataset || !token) {
    throw new Error("SANITY_PROJECT_ID, SANITY_DATASET, and SANITY_WRITE_TOKEN are required");
  }

  const client = createClient({
    projectId,
    dataset,
    apiVersion: "2026-12-03",
    token,
    useCdn: false,
  });
  await client.fetch<number>(`count(*[_type == "productContent"])`);

  await ensureSampleProducts();

  const products = await prisma.product.findMany({
    include: { slug: true },
    orderBy: { sku: "asc" },
  });
  const missingSlug = products.filter((product) => !product.slug);
  if (missingSlug.length > 0) {
    throw new Error(
      `These products have no Postgres slug: ${missingSlug.map((product) => product.sku).join(", ")}`,
    );
  }

  const asset = await client.assets.upload("image", placeholderPng, {
    filename: "placeholder.png",
    contentType: "image/png",
  });

  for (const product of products) {
    const slug = product.slug?.slug;
    if (!slug) continue;
    const variantGroup = samples.find((sample) => sample.sku === product.sku)?.variantGroup;
    await client.createOrReplace({
      _id: documentId(product.sku),
      _type: "productContent",
      sku: product.sku,
      slug,
      title: product.name,
      shortDescription: product.description ?? `${product.name} from Glen Appin.`,
      longDescription: [
        paragraph(product.description ?? `${product.name} is part of the Glen Appin collection.`),
      ],
      images: [
        {
          _type: "image",
          _key: "cover",
          alt: product.name,
          hotspot: { x: 0.5, y: 0.5, height: 1, width: 1 },
          asset: { _type: "reference", _ref: asset._id },
        },
      ],
      ...(variantGroup ? { variantGroup } : {}),
      featured: false,
      relatedSkus: [],
      seo: {
        _type: "seo",
        title: product.name,
        description: product.description ?? product.name,
        ogImage: {
          _type: "image",
          asset: { _type: "reference", _ref: asset._id },
        },
      },
    });
    console.log(`Upserted productContent ${product.sku} -> ${slug}`);
  }

  console.log(`Seeded ${products.length} productContent documents.`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
