import "server-only";

import { CrmError, crmRequest } from "@/lib/crm/client";
import type { CrmCatalogueItem, CrmCataloguePage, CrmCatalogueProduct } from "@/lib/crm/types";

const CACHE_MS = 30_000;

type CatalogueSnapshot = {
  currency: string | null;
  pricesIncludeTax: boolean;
  items: CrmCatalogueItem[];
};

let cache: { expires: number; snapshot: CatalogueSnapshot } | null = null;

export function clearCatalogueCache(): void {
  cache = null;
}

export async function loadCatalogue(): Promise<CatalogueSnapshot> {
  if (cache && cache.expires > Date.now()) return cache.snapshot;
  const items: CrmCatalogueItem[] = [];
  let cursor: string | null = null;
  let currency: string | null = null;
  let pricesIncludeTax = false;
  for (let page = 0; page < 20; page += 1) {
    const path = cursor ? `/api/v1/catalogue?cursor=${encodeURIComponent(cursor)}` : "/api/v1/catalogue";
    const body = cataloguePage(await crmRequest(path));
    if (currency === null) currency = body.currency;
    pricesIncludeTax = body.pricesIncludeTax;
    items.push(...body.items);
    if (!body.nextCursor) break;
    cursor = body.nextCursor;
  }
  const snapshot = { currency, pricesIncludeTax, items };
  cache = { expires: Date.now() + CACHE_MS, snapshot };
  return snapshot;
}

export async function loadCatalogueItem(sku: string): Promise<CrmCatalogueProduct | null> {
  try {
    return catalogueProduct(await crmRequest(`/api/v1/catalogue/${encodeURIComponent(sku)}`));
  } catch (error) {
    if (error instanceof CrmError && error.status === 404) return null;
    throw error;
  }
}

function cataloguePage(value: unknown): CrmCataloguePage {
  const row = objectOf(value);
  return {
    currency: textOrNull(row.currency),
    pricesIncludeTax: row.pricesIncludeTax === true,
    nextCursor: textOrNull(row.nextCursor),
    items: Array.isArray(row.items) ? row.items.flatMap((item) => {
      const parsed = catalogueItem(item);
      return parsed ? [parsed] : [];
    }) : [],
  };
}

function catalogueProduct(value: unknown): CrmCatalogueProduct {
  const row = objectOf(value);
  const item = catalogueItem(row.item);
  if (!item) throw new Error("The CRM catalogue item was not valid.");
  return {
    currency: textOrNull(row.currency),
    pricesIncludeTax: row.pricesIncludeTax === true,
    item,
  };
}

function catalogueItem(value: unknown): CrmCatalogueItem | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (typeof row.sku !== "string" || !row.sku || typeof row.name !== "string") return null;
  return {
    sku: row.sku,
    name: row.name,
    type: typeof row.type === "string" ? row.type : "",
    uom: typeof row.uom === "string" ? row.uom : "",
    category: textOrNull(row.category),
    attributes: attributesOf(row.attributes),
    price: textOrNull(row.price),
    priceUom: textOrNull(row.priceUom),
    tracked: typeof row.tracked === "boolean" ? row.tracked : null,
    available: textOrNull(row.available),
  };
}

function attributesOf(value: unknown): Record<string, string> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const attributes: Record<string, string> = {};
  for (const [key, inner] of Object.entries(value)) {
    if (typeof inner === "string") attributes[key] = inner;
  }
  return attributes;
}

function objectOf(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

function textOrNull(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}
