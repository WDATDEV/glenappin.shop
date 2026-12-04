import "server-only";

import { chunk, getAvailability, getPrices } from "@/lib/erp";
import { decimalChanged } from "@/lib/cart/rules";
import type { CartQuote } from "@/lib/cart/types";
import { isDecimalString } from "@/lib/sync/batch";
import type { CartCatalogLine } from "@/lib/cart/catalog";

export type { CartQuote };

export async function quoteCart(lines: { sku: string }[], catalog: CartCatalogLine[]): Promise<CartQuote[]> {
  const skus = [...new Set(lines.map((line) => line.sku))];
  if (skus.length === 0) return [];
  const priceBySku = new Map<string, { price: string | null }>();
  const stockBySku = new Map<string, { tracked: boolean; available: string | null }>();
  let currency: string | null = null;
  for (const batch of chunk(skus, 50)) {
    const [prices, stock] = await Promise.all([getPrices(batch), getAvailability(batch)]);
    if (currency === null && prices.currency) currency = prices.currency;
    for (const item of prices.items) {
      const row = readPrice(item);
      if (row) priceBySku.set(row.sku, row);
    }
    for (const item of stock.items) {
      const row = readStock(item);
      if (row) stockBySku.set(row.sku, row);
    }
  }
  const catalogBySku = new Map(catalog.map((line) => [line.sku, line]));

  return skus.map((sku) => {
    const cached = catalogBySku.get(sku);
    const price = priceBySku.get(sku);
    const availability = stockBySku.get(sku);
    const livePrice = price === undefined ? null : price.price;
    const tracked = availability?.tracked ?? false;
    const available = availability === undefined ? null : availability.available;
    const currencyChanged = (cached?.currency ?? null) !== (currency ?? null);
    return {
      sku,
      price: livePrice,
      currency,
      available,
      tracked,
      priceChanged:
        decimalChanged(cached?.price ?? null, livePrice) ||
        (currencyChanged && ((cached?.price ?? null) != null || livePrice != null)),
      stockChanged:
        (cached?.tracked ?? false) !== tracked || decimalChanged(cached?.available ?? null, available),
    };
  });
}

function readPrice(value: unknown): { sku: string; price: string | null } | null {
  if (!value || typeof value !== "object") return null;
  const row = value as { sku?: unknown; price?: unknown };
  if (typeof row.sku !== "string" || !row.sku) return null;
  if (row.price === null) return { sku: row.sku, price: null };
  if (typeof row.price !== "string" || !isDecimalString(row.price)) return null;
  return { sku: row.sku, price: row.price };
}

function readStock(value: unknown): { sku: string; tracked: boolean; available: string | null } | null {
  if (!value || typeof value !== "object") return null;
  const row = value as { sku?: unknown; tracked?: unknown; available?: unknown };
  if (typeof row.sku !== "string" || !row.sku || typeof row.tracked !== "boolean") return null;
  if (row.available === null) return { sku: row.sku, tracked: row.tracked, available: null };
  if (typeof row.available !== "string" || !isDecimalString(row.available)) return null;
  return { sku: row.sku, tracked: row.tracked, available: row.available };
}
