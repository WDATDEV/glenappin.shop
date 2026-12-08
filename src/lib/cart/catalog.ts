import "server-only";

import { loadCatalogue } from "@/lib/crm";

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
  const catalogue = await loadCatalogue();
  const bySku = new Map(catalogue.items.map((item) => [item.sku, item]));
  return wanted.map((sku) => {
    const row = bySku.get(sku);
    return {
      sku,
      name: row?.name ?? sku,
      slug: sku,
      imageUrl: picture(row?.attributes ?? null),
      price: row?.price ?? null,
      currency: row ? catalogue.currency : null,
      tracked: row?.tracked === true,
      available: row?.available ?? null,
    };
  });
}

function picture(attributes: Record<string, string> | null): string | null {
  if (!attributes) return null;
  for (const [key, value] of Object.entries(attributes)) {
    if (!/image|photo|thumbnail|picture/i.test(key)) continue;
    try {
      const url = new URL(value);
      if (url.protocol === "https:" || url.protocol === "http:") return value;
    } catch {
      continue;
    }
  }
  return null;
}
