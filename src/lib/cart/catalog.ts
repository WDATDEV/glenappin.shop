import "server-only";

import { defineQuery } from "next-sanity";

import { cms } from "@/lib/cms/client";
import { prisma } from "@/lib/db";

const imageQuery = defineQuery(`*[_type == "productContent" && sku in $skus]{
  sku,
  title,
  "image": images[0]{ "url": asset->url }
}`);

export type CartCatalogLine = {
  sku: string;
  name: string;
  slug: string | null;
  imageUrl: string | null;
  price: string | null;
  currency: string | null;
  tracked: boolean;
  available: string | null;
};

export async function loadCartCatalog(skus: string[]): Promise<CartCatalogLine[]> {
  const wanted = [...new Set(skus.map((sku) => sku.trim()).filter(Boolean))];
  if (wanted.length === 0) return [];
  const rows = await prisma.product.findMany({
    where: { sku: { in: wanted } },
    include: { price: true, stock: true, slug: true },
  });
  const images = await loadImages(wanted);
  const bySku = new Map(rows.map((row) => [row.sku, row]));
  return wanted.map((sku) => {
    const row = bySku.get(sku);
    const content = images.get(sku);
    const name = content?.title?.trim() || row?.name || sku;
    return {
      sku,
      name,
      slug: row?.slug?.slug ?? null,
      imageUrl: imageUrl(content?.image),
      price: row?.price?.price ?? null,
      currency: row?.price?.currency ?? null,
      tracked: row?.stock?.tracked ?? false,
      available: row?.stock?.available ?? null,
    };
  });
}

async function loadImages(skus: string[]): Promise<Map<string, { title: string | null; image: string | null }>> {
  try {
    const rows = await cms.fetch<{ sku: string; title: string | null; image: { url: string | null } | null }[]>(
      imageQuery,
      { skus },
      { cache: "no-store" },
    );
    return new Map(
      rows.map((row) => [row.sku, { title: row.title, image: row.image?.url ?? null }]),
    );
  } catch (error) {
    console.info("Cart CMS unavailable", error instanceof Error ? error.message : "failed");
    return new Map();
  }
}

function imageUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}
