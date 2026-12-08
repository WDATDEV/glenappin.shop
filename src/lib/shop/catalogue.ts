import "server-only";

import { loadCatalogue, loadCatalogueItem, type CrmCatalogueItem } from "@/lib/crm";
import type { HomeProduct } from "@/lib/shop/assemble";

export type ShopCatalogue = {
  currency: string | null;
  pricesIncludeTax: boolean;
  items: ShopProduct[];
};

export type ShopProduct = CrmCatalogueItem & {
  currency: string | null;
  imageUrl: string | null;
  description: string | null;
};

export function categoryHref(category: string): string {
  return `/product-category/${encodeURIComponent(category)}`;
}

export async function shopCatalogue(): Promise<ShopCatalogue> {
  try {
    const catalogue = await loadCatalogue();
    return {
      currency: catalogue.currency,
      pricesIncludeTax: catalogue.pricesIncludeTax,
      items: catalogue.items.map((item) => toShopProduct(item, catalogue.currency)),
    };
  } catch (error) {
    console.info("CRM catalogue unavailable", error instanceof Error ? error.message : "failed");
    return { currency: null, pricesIncludeTax: false, items: [] };
  }
}

export async function shopProduct(sku: string): Promise<ShopProduct | null> {
  const found = await loadCatalogueItem(sku);
  if (!found) return null;
  return toShopProduct(found.item, found.currency);
}

export function toCard(product: ShopProduct): HomeProduct {
  return {
    sku: product.sku,
    name: product.name,
    slug: product.sku,
    imageUrl: product.imageUrl,
    imageAlt: product.name,
    hoverImageUrl: null,
    hoverImageAlt: "",
    price: product.price,
    currency: product.currency,
    tracked: product.tracked === true,
    available: product.available,
  };
}

export function categoriesOf(items: ShopProduct[]): string[] {
  const names = new Set<string>();
  for (const item of items) {
    const category = item.category?.trim();
    if (category) names.add(category);
  }
  return [...names].sort((left, right) => left.localeCompare(right));
}

export function toShopProduct(item: CrmCatalogueItem, currency: string | null): ShopProduct {
  return {
    ...item,
    currency,
    imageUrl: imageOf(item.attributes),
    description: textAttribute(item.attributes, ["description", "details", "summary"]),
  };
}

function imageOf(attributes: Record<string, string> | null): string | null {
  if (!attributes) return null;
  for (const [key, value] of Object.entries(attributes)) {
    if (!/image|photo|thumbnail|picture/i.test(key)) continue;
    if (isPicture(value)) return value;
  }
  for (const value of Object.values(attributes)) {
    if (isPicture(value)) return value;
  }
  return null;
}

function textAttribute(attributes: Record<string, string> | null, keys: string[]): string | null {
  if (!attributes) return null;
  for (const key of keys) {
    const value = attributes[key]?.trim();
    if (value) return value;
  }
  return null;
}

function isPicture(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
