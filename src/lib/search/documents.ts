import { parse } from "@/lib/db/money";
import { plainText } from "@/lib/shop/product-view";

export type ProductDocument = {
  sku: string;
  slug: string;
  name: string;
  description: string;
  category: string | null;
  attributes: Record<string, string>;
  price: string | null;
  currency: string | null;
  inStock: boolean;
  image: string | null;
};

export type CatalogSource = {
  sku: string;
  name: string;
  slug: string;
  category: string | null;
  attributes: unknown;
  description: string | null;
  price: string | null;
  currency: string | null;
  tracked: boolean | null;
  available: string | null;
};

export type ContentSource = {
  title?: string | null;
  shortDescription?: string | null;
  longDescription?: unknown;
  image?: string | null;
};

const DECIMAL = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/;

export function inStock(tracked: boolean | null, available: string | null): boolean {
  if (tracked !== true) return true;
  if (!available || !DECIMAL.test(available.trim())) return false;
  return parse(available.trim()).gt(0);
}

export function searchDocument(row: CatalogSource, content?: ContentSource | null): ProductDocument {
  const name = content?.title?.trim() || row.name;
  const description =
    content?.shortDescription?.trim() ||
    plainText(content?.longDescription) ||
    row.description?.trim() ||
    "";
  return {
    sku: row.sku,
    slug: row.slug,
    name,
    description: description.slice(0, 5000),
    category: row.category?.trim() || null,
    attributes: attributeObject(row.attributes),
    price: moneyOrNull(row.price),
    currency: row.currency?.trim() || null,
    inStock: inStock(row.tracked, row.available),
    image: imageOrNull(content?.image),
  };
}

function attributeObject(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const attributes: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (key === "variantGroup") continue;
    if (typeof entry === "string" && entry.trim()) attributes[key] = entry.trim();
  }
  return attributes;
}

function moneyOrNull(value: string | null): string | null {
  const money = value?.trim() ?? "";
  return DECIMAL.test(money) ? money : null;
}

function imageOrNull(value: string | null | undefined): string | null {
  const image = value?.trim() ?? "";
  if (!image) return null;
  try {
    const url = new URL(image);
    return url.protocol === "https:" ? image : null;
  } catch {
    return null;
  }
}
