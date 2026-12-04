import "server-only";

import { cache } from "react";
import { unstable_cache } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { defineQuery } from "next-sanity";

import { cms } from "@/lib/cms/client";
import { getSiteSettings } from "@/lib/cms/queries";
import { prisma } from "@/lib/db";
import { publicEnv } from "@/lib/env";
import type { HomeProduct } from "@/lib/shop/assemble";
import {
  categoryCrumbs,
  defaultProductNotes,
  plainText,
  productJsonLd,
  variantAxes,
  type VariantAxis,
  type VariantProduct,
} from "@/lib/shop/product-view";

const contentQuery = defineQuery(`
  *[_type == "productContent" && sku == $sku][0]{
    title,
    shortDescription,
    longDescription,
    "images": images[]{ alt, "url": asset->url },
    variantGroup,
    seo{ title, description, "ogImageUrl": ogImage.asset->url },
    relatedSkus,
    "siblingSkus": *[_type == "productContent" && variantGroup == ^.variantGroup && variantGroup > ""].sku
  }
`);

const imageQuery = defineQuery(`
  *[_type == "productContent" && sku in $skus]{
    sku,
    title,
    "images": images[0...2]{ alt, "url": asset->url }
  }
`);

export type ProductImage = { url: string | null; alt: string };

export type ProductPageData = {
  sku: string;
  slug: string;
  name: string;
  price: string | null;
  currency: string | null;
  tracked: boolean;
  available: string | null;
  description: unknown;
  fallbackDescription: string | null;
  images: ProductImage[];
  crumbs: { name: string; href: string }[];
  axes: VariantAxis[];
  notes: { delivery: string; returns: string; materials: string };
  related: HomeProduct[];
  seo: { title: string; description: string; ogImageUrl: string | null };
  jsonLd: Record<string, unknown>;
};

type CatalogProduct = {
  sku: string;
  name: string;
  category: string | null;
  attributes: Prisma.JsonValue | null;
  description: string | null;
  slug: string;
  price: string | null;
  currency: string | null;
  tracked: boolean | null;
  available: string | null;
};

type ContentDoc = {
  title: string | null;
  shortDescription: string | null;
  longDescription: unknown;
  images: { alt: string | null; url: string | null }[] | null;
  variantGroup: string | null;
  seo: { title: string | null; description: string | null; ogImageUrl: string | null } | null;
  relatedSkus: string[] | null;
  siblingSkus: string[] | null;
};

export const getProductPage = cache(async (slug: string): Promise<ProductPageData | null> => {
  const found = await prisma.slug.findUnique({ where: { slug }, select: { sku: true } });
  if (!found) return null;
  return cachedProduct(found.sku);
});

function cachedProduct(sku: string): Promise<ProductPageData | null> {
  return unstable_cache(() => loadProduct(sku), ["product-page", "jsonld", sku], {
    revalidate: 300,
    tags: ["stock", `product:${sku}`],
  })();
}

async function loadProduct(sku: string): Promise<ProductPageData | null> {
  const current = await readProducts([sku]);
  const product = current[0];
  if (!product) return null;

  const [content, settings] = await Promise.all([loadContent(sku), loadNotes()]);
  const siblingSkus = await resolveSiblings(product, content);
  const relatedSkus = (content?.relatedSkus ?? []).filter((item) => item && item !== sku).slice(0, 4);
  const categorySkus =
    relatedSkus.length >= 4 || !product.category
      ? []
      : await skusInCategory(product.category, sku, 8);

  const wanted = unique([...siblingSkus, ...relatedSkus, ...categorySkus]);
  const rows = await readProducts(wanted);
  const bySku = new Map(rows.map((row) => [row.sku, row]));
  const images = await loadImages(wanted);
  const siblings = siblingSkus
    .map((item) => bySku.get(item))
    .filter((row): row is CatalogProduct => Boolean(row))
    .map(toVariant);
  const currentVariant = toVariant(product);
  const related = pickRelated(sku, relatedSkus, categorySkus, bySku, images);

  const name = content?.title?.trim() || product.name;
  const description =
    content?.seo?.description?.trim() ||
    content?.shortDescription?.trim() ||
    plainText(content?.longDescription) ||
    product.description?.trim() ||
    `${name} from Glen Appin.`;
  const gallery = galleryImages(content?.images, name);
  const priced = {
    price: product.price,
    currency: product.currency,
    tracked: product.tracked ?? false,
    available: product.available,
  };

  return {
    sku,
    slug: product.slug,
    name,
    ...priced,
    description: content?.longDescription ?? null,
    fallbackDescription: product.description?.trim() || content?.shortDescription?.trim() || null,
    images: gallery,
    crumbs: categoryCrumbs(product.category),
    axes: variantAxes(currentVariant, siblings),
    notes: settings,
    related,
    seo: {
      title: content?.seo?.title?.trim() || name,
      description,
      ogImageUrl: content?.seo?.ogImageUrl || gallery.find((image) => image.url)?.url || null,
    },
    jsonLd: productJsonLd({
      name,
      sku,
      slug: product.slug,
      description,
      images: gallery.flatMap((image) => (image.url ? [image.url] : [])),
      ...priced,
      origin: publicEnv.NEXT_PUBLIC_SITE_URL,
    }),
  };
}

async function readProducts(skus: string[]): Promise<CatalogProduct[]> {
  if (skus.length === 0) return [];
  return prisma.$queryRaw<CatalogProduct[]>`
    SELECT
      p.sku,
      p.name,
      p.category,
      p.attributes,
      p.description,
      sl.slug,
      pr.price,
      pr.currency,
      st.tracked,
      st.available
    FROM "Product" p
    INNER JOIN "Slug" sl ON sl.sku = p.sku
    LEFT JOIN "Price" pr ON pr.sku = p.sku
    LEFT JOIN "Stock" st ON st.sku = p.sku
    WHERE p.status = 'ACTIVE'
      AND p.sku IN (${Prisma.join(skus)})
  `;
}

async function skusInGroup(group: string): Promise<string[]> {
  const rows = await prisma.$queryRaw<{ sku: string }[]>`
    SELECT sku FROM "Product"
    WHERE status = 'ACTIVE' AND attributes->>'variantGroup' = ${group}
  `;
  return rows.map((row) => row.sku);
}

async function skusInCategory(category: string, sku: string, limit: number): Promise<string[]> {
  const rows = await prisma.$queryRaw<{ sku: string }[]>`
    SELECT p.sku
    FROM "Product" p
    INNER JOIN "Slug" sl ON sl.sku = p.sku
    WHERE p.status = 'ACTIVE' AND p.category = ${category} AND p.sku <> ${sku}
    ORDER BY p.name ASC, p.sku ASC
    LIMIT ${limit}
  `;
  return rows.map((row) => row.sku);
}

async function loadContent(sku: string): Promise<ContentDoc | null> {
  try {
    return await cms.fetch<ContentDoc | null>(contentQuery, { sku }, { cache: "no-store" });
  } catch (error) {
    console.info("Product CMS unavailable", error instanceof Error ? error.message : "failed");
    return null;
  }
}

async function loadImages(skus: string[]): Promise<Map<string, { title: string | null; images: ProductImage[] }>> {
  if (skus.length === 0) return new Map();
  try {
    const rows = await cms.fetch<
      { sku: string; title: string | null; images: { alt: string | null; url: string | null }[] | null }[]
    >(imageQuery, { skus }, { cache: "no-store" });
    return new Map(
      rows.map((row) => [
        row.sku,
        {
          title: row.title,
          images: (row.images ?? []).map((image) => ({
            url: image.url,
            alt: image.alt?.trim() || row.title?.trim() || row.sku,
          })),
        },
      ]),
    );
  } catch (error) {
    console.info("Product images unavailable", error instanceof Error ? error.message : "failed");
    return new Map();
  }
}

async function loadNotes(): Promise<ProductPageData["notes"]> {
  try {
    const settings = await getSiteSettings();
    return {
      delivery: settings?.deliveryNote?.trim() || defaultProductNotes.delivery,
      returns: settings?.returnsNote?.trim() || defaultProductNotes.returns,
      materials: settings?.materialsNote?.trim() || defaultProductNotes.materials,
    };
  } catch (error) {
    console.info("Product notes unavailable", error instanceof Error ? error.message : "failed");
    return { ...defaultProductNotes };
  }
}

function pickRelated(
  sku: string,
  preferred: string[],
  fallback: string[],
  rows: Map<string, CatalogProduct>,
  images: Map<string, { title: string | null; images: ProductImage[] }>,
): HomeProduct[] {
  const chosen: HomeProduct[] = [];
  const seen = new Set<string>([sku]);
  for (const item of [...preferred, ...fallback]) {
    if (chosen.length >= 4 || seen.has(item)) continue;
    const row = rows.get(item);
    if (!row) continue;
    seen.add(item);
    chosen.push(toCard(row, images.get(item)));
  }
  return chosen;
}

function toCard(
  row: CatalogProduct,
  content: { title: string | null; images: ProductImage[] } | undefined,
): HomeProduct {
  const name = content?.title?.trim() || row.name;
  const [first, second] = content?.images ?? [];
  return {
    sku: row.sku,
    name,
    slug: row.slug,
    imageUrl: first?.url ?? null,
    imageAlt: first?.alt || name,
    hoverImageUrl: second?.url ?? null,
    hoverImageAlt: second?.alt || name,
    price: row.price,
    currency: row.currency,
    tracked: row.tracked ?? false,
    available: row.available,
  };
}

function toVariant(row: CatalogProduct): VariantProduct {
  return {
    sku: row.sku,
    slug: row.slug,
    price: row.price,
    currency: row.currency,
    tracked: row.tracked ?? false,
    available: row.available,
    attributes: readAttributes(row.attributes),
  };
}

function galleryImages(
  images: { alt: string | null; url: string | null }[] | null | undefined,
  name: string,
): ProductImage[] {
  const gallery = (images ?? [])
    .filter((image) => image.url || image.alt)
    .map((image) => ({ url: image.url, alt: image.alt?.trim() || name }));
  return gallery.length > 0 ? gallery : [{ url: null, alt: name }];
}

function readAttributes(value: Prisma.JsonValue | null): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const attributes: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (key === "variantGroup") continue;
    if (typeof entry === "string" && entry.trim()) attributes[key] = entry.trim();
  }
  return attributes;
}

function variantGroupOf(value: Prisma.JsonValue | null): string | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const group = (value as { variantGroup?: unknown }).variantGroup;
  return typeof group === "string" && group.trim() ? group.trim() : null;
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

async function resolveSiblings(product: CatalogProduct, content: ContentDoc | null): Promise<string[]> {
  const fromCms = (content?.siblingSkus ?? []).filter((item) => item && item !== product.sku);
  if (content?.variantGroup?.trim() && fromCms.length > 0) return unique([product.sku, ...fromCms]);
  const group = variantGroupOf(product.attributes) || content?.variantGroup?.trim() || "";
  if (!group) return [product.sku];
  return unique([product.sku, ...(await skusInGroup(group))]);
}
