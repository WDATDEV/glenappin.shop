"use client";

import { ShopImage } from "@/components/shop/ShopImage";
import { Button } from "@/components/ui/Button";
import { Link } from "@/components/ui/Link";
import { stepQty } from "@/lib/cart/qty";
import type { ShownLine } from "@/lib/cart/present";
import { priceLabel } from "@/lib/shop/product-view";
export function CheckoutButton({ disabled }: { disabled: boolean }) {
  const className =
    "inline-flex min-h-11 w-full items-center justify-center rounded-sm bg-primary px-5 text-body-xs font-semibold tracking-[0.14em] text-neutral-950 uppercase no-underline hover:no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
  if (disabled) {
    return (
      <button type="button" className={`${className} cursor-not-allowed opacity-60`} disabled>
        Proceed to checkout
      </button>
    );
  }
  return (
    <Link href="/checkout" className={className}>
      Proceed to checkout
    </Link>
  );
}

export function CartLines({
  lines,
  onQty,
  onRemove,
  onUpdate,
}: {
  lines: ShownLine[];
  onQty: (sku: string, qty: string) => void;
  onRemove: (sku: string) => void;
  onUpdate: (sku: string) => void;
}) {
  return (
    <ul className="flex flex-col">
      {lines.map((line) => (
        <li key={line.sku} className="flex gap-4 border-b border-neutral-200 py-5">
          <span className="relative h-20 w-20 shrink-0 overflow-hidden bg-neutral-100">
            <ShopImage src={line.imageUrl} alt="" sizes="80px" />
          </span>
          <div className="min-w-0 flex-1">
            {line.slug ? (
              <Link href={`/product/${encodeURIComponent(line.sku)}`} className="font-serif text-heading-4 no-underline hover:no-underline">
                {line.name}
              </Link>
            ) : (
              <p className="font-serif text-heading-4">{line.name}</p>
            )}
            <p className="mt-1 text-body-s text-neutral-500">{priceLabel(line.price, line.currency)}</p>
            {line.blockLabel ? <p className="mt-2 text-body-s">{line.blockLabel}</p> : null}
            {line.stockNote ? <p className="mt-2 text-body-s">{line.stockNote}</p> : null}
            {line.priceNote ? <p className="mt-2 text-body-s">{line.priceNote}</p> : null}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <div className="flex items-center border border-neutral-200" role="group" aria-label={`Quantity for ${line.name}`}>
                <button
                  type="button"
                  className="inline-flex h-11 w-11 items-center justify-center disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label={`Decrease quantity for ${line.name}`}
                  disabled={line.blocked}
                  onClick={() => {
                    const next = stepQty(line.qty, -1);
                    if (next) onQty(line.sku, next);
                    else onRemove(line.sku);
                  }}
                >
                  −
                </button>
                <span className="min-w-8 text-center text-body-s" aria-live="polite" aria-atomic="true">
                  {line.qty}
                </span>
                <button
                  type="button"
                  className="inline-flex h-11 w-11 items-center justify-center disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label={`Increase quantity for ${line.name}`}
                  disabled={line.blocked}
                  onClick={() => {
                    const next = stepQty(line.qty, 1);
                    if (next) onQty(line.sku, next);
                  }}
                >
                  +
                </button>
              </div>
              <button
                type="button"
                className="min-h-11 text-body-s underline underline-offset-4"
                aria-label={`Remove ${line.name}`}
                onClick={() => onRemove(line.sku)}
              >
                Remove
              </button>
              {line.canUpdate ? (
                <Button variant="secondary" className="px-3" onClick={() => onUpdate(line.sku)}>
                  Update
                </Button>
              ) : null}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
