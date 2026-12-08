import "server-only";

import { decimalChanged } from "@/lib/cart/rules";
import type { CartQuote } from "@/lib/cart/types";
import type { CartCatalogLine } from "@/lib/cart/catalog";
import { loadCatalogue } from "@/lib/crm";

export type { CartQuote };

export async function quoteCart(lines: { sku: string }[], catalog: CartCatalogLine[]): Promise<CartQuote[]> {
  const skus = [...new Set(lines.map((line) => line.sku))];
  if (skus.length === 0) return [];
  const catalogue = await loadCatalogue();
  const live = new Map(catalogue.items.map((item) => [item.sku, item]));
  const catalogBySku = new Map(catalog.map((line) => [line.sku, line]));

  return skus.map((sku) => {
    const cached = catalogBySku.get(sku);
    const item = live.get(sku);
    const livePrice = item?.price ?? null;
    const currency = item ? catalogue.currency : null;
    const tracked = item?.tracked === true;
    const available = item?.available ?? null;
    const currencyChanged = (cached?.currency ?? null) !== currency;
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
