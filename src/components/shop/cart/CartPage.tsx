"use client";

import { useEffect, useRef, useState } from "react";

import { CartLines, CheckoutButton } from "@/components/shop/cart/CartLines";
import { Link } from "@/components/ui/Link";
import { presentLine } from "@/lib/cart/present";
import { subtotal } from "@/lib/cart/qty";
import { useCart } from "@/lib/cart/store";
import type { CartDisplayLine, CartQuote } from "@/lib/cart/types";
import { priceLabel } from "@/lib/shop/product-view";

export function CartPage() {
  const lines = useCart((state) => state.lines);
  const hydrated = useCart((state) => state.hydrated);
  const setQty = useCart((state) => state.setQty);
  const remove = useCart((state) => state.remove);
  const [display, setDisplay] = useState<Map<string, CartDisplayLine>>(new Map());
  const [quotes, setQuotes] = useState<Map<string, CartQuote>>(new Map());
  const [status, setStatus] = useState<"pending" | "ready" | "error">("pending");
  const [seenPrices, setSeenPrices] = useState<Set<string>>(new Set());
  const started = useRef(false);

  useEffect(() => {
    void useCart.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (!hydrated || started.current) return;
    started.current = true;
    const current = useCart.getState().lines;
    if (current.length === 0) {
      setStatus("ready");
      return;
    }
    const payload = current.map((line) => ({ sku: line.sku, qty: line.qty }));
    void Promise.all([
      fetch("/api/cart/lines", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ skus: payload.map((line) => line.sku) }),
      }),
      fetch("/api/cart/validate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lines: payload }),
      }),
    ])
      .then(async ([catalogResponse, quoteResponse]) => {
        if (catalogResponse.ok) {
          const body = (await catalogResponse.json()) as { lines?: CartDisplayLine[] };
          setDisplay(new Map((body.lines ?? []).map((line) => [line.sku, line])));
        }
        if (!quoteResponse.ok) {
          setStatus("error");
          return;
        }
        const body = (await quoteResponse.json()) as { lines?: CartQuote[] };
        setQuotes(new Map((body.lines ?? []).map((line) => [line.sku, line])));
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, [hydrated]);

  if (!hydrated || (status === "pending" && lines.length > 0)) {
    return (
      <div>
        <h1 className="font-serif text-heading-1">Your bag</h1>
        <ul aria-busy="true" aria-label="Loading your bag" className="mt-10 flex flex-col gap-6">
          {Array.from({ length: 2 }, (_, index) => (
            <li key={index} className="flex gap-4">
              <div className="h-20 w-20 animate-pulse bg-neutral-100" />
              <div className="flex-1">
                <div className="h-5 w-1/3 animate-pulse bg-neutral-100" />
                <div className="mt-3 h-4 w-24 animate-pulse bg-neutral-100" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const shown = lines.map((line) =>
    presentLine(line.qty, display.get(line.sku), quotes.get(line.sku), seenPrices.has(line.sku)),
  );
  const total = subtotal(shown);
  const currency = shown.find((line) => line.currency)?.currency ?? null;
  const blocked = status !== "ready" || shown.some((line) => line.blocked);

  return (
    <div>
      <h1 className="font-serif text-heading-1">Your bag</h1>
      {shown.length === 0 ? (
        <p className="mt-8 max-w-xl text-body-l text-neutral-500">Your bag is empty.</p>
      ) : (
        <>
          {status === "error" ? (
            <p className="mt-6 text-body-m" role="status">
              We couldn&apos;t check live availability.
            </p>
          ) : null}
          <div className="mt-6 max-w-3xl">
            <CartLines
              lines={shown}
              onQty={setQty}
              onRemove={remove}
              onUpdate={(sku) => {
                const line = shown.find((item) => item.sku === sku);
                if (line?.updateQty) setQty(sku, line.updateQty);
                setSeenPrices((current) => new Set(current).add(sku));
              }}
            />
          </div>
          <p className="mt-8 flex max-w-3xl items-baseline justify-between text-body-l">
            <span>Subtotal</span>
            <span>{total && currency ? priceLabel(total, currency) : "—"}</span>
          </p>
          <div className="mt-6 max-w-xs">
            <CheckoutButton disabled={blocked} />
          </div>
        </>
      )}
      <Link href="/" className="mt-8 inline-flex min-h-11 items-center">
        Continue shopping
      </Link>
    </div>
  );
}
