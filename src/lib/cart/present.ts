import { parse } from "@/lib/db/money";
import { parseQty } from "@/lib/cart/qty";
import { blocksCheckout, lowStock, soldOut, unpriced } from "@/lib/cart/rules";
import type { CartDisplayLine, CartQuote } from "@/lib/cart/types";
import { priceLabel } from "@/lib/shop/product-view";

export type ShownLine = {
  sku: string;
  qty: string;
  name: string;
  slug: string | null;
  imageUrl: string | null;
  price: string | null;
  currency: string | null;
  blocked: boolean;
  blockLabel: string | null;
  stockNote: string | null;
  priceNote: string | null;
  canUpdate: boolean;
  updateQty: string | null;
};

export function presentLine(
  qty: string,
  display: CartDisplayLine | undefined,
  quote: CartQuote | undefined,
  priceSeen: boolean,
): ShownLine {
  const price = quote ? quote.price : (display?.price ?? null);
  const currency = quote ? quote.currency : (display?.currency ?? null);
  const tracked = quote ? quote.tracked : (display?.tracked ?? false);
  const available = quote ? quote.available : (display?.available ?? null);
  const blocked = blocksCheckout({ price, currency, tracked, available });
  const wanted = parseQty(qty);
  let updateQty: string | null = null;
  if (!blocked && available && wanted) {
    try {
      const left = parse(available);
      if (left.gt(0) && wanted.gt(left)) updateQty = left.toString();
    } catch {
      updateQty = null;
    }
  }
  const priceNote =
    quote?.priceChanged && !priceSeen && price && currency ? `Price updated to ${priceLabel(price, currency)}` : null;

  return {
    sku: display?.sku ?? quote?.sku ?? "",
    qty,
    name: display?.name ?? quote?.sku ?? "Piece",
    slug: display?.slug ?? null,
    imageUrl: display?.imageUrl ?? null,
    price,
    currency,
    blocked,
    blockLabel: soldOut(tracked, available) ? "Sold out" : unpriced(price, currency) ? "Unavailable" : null,
    stockNote: blocked ? null : lowStock(tracked, available, qty),
    priceNote,
    canUpdate: updateQty !== null || priceNote !== null,
    updateQty,
  };
}
