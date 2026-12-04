"use client";

import { useEffect, useState } from "react";

import { ShopImage } from "@/components/shop/ShopImage";
import { Button } from "@/components/ui/Button";
import { Link } from "@/components/ui/Link";
import { subtotal } from "@/lib/cart/qty";
import { useCart } from "@/lib/cart/store";
import type { CartDisplayLine } from "@/lib/cart/types";
import { priceLabel } from "@/lib/shop/product-view";

export function CheckoutSummary({
  payLabel,
  emptyLabel,
}: {
  payLabel: string;
  emptyLabel: string;
}) {
  const lines = useCart((state) => state.lines);
  const hydrated = useCart((state) => state.hydrated);
  const [display, setDisplay] = useState<Map<string, CartDisplayLine>>(new Map());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void useCart.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const current = useCart.getState().lines;
    if (current.length === 0) {
      setReady(true);
      return;
    }
    const controller = new AbortController();
    void fetch("/api/cart/lines", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ skus: current.map((line) => line.sku) }),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("cart lines failed");
        const body = (await response.json()) as { lines?: CartDisplayLine[] };
        setDisplay(new Map((body.lines ?? []).map((line) => [line.sku, line])));
        setReady(true);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setReady(true);
      });
    return () => controller.abort();
  }, [hydrated]);

  if (!hydrated || !ready) {
    return (
      <ul aria-busy="true" aria-label="Loading your bag" className="mt-10 flex max-w-3xl flex-col gap-6">
        <li className="flex gap-4">
          <div className="h-20 w-20 animate-pulse bg-neutral-100" />
          <div className="flex-1">
            <div className="h-5 w-1/3 animate-pulse bg-neutral-100" />
            <div className="mt-3 h-4 w-24 animate-pulse bg-neutral-100" />
          </div>
        </li>
      </ul>
    );
  }

  const shown = lines.map((line) => {
    const item = display.get(line.sku);
    return {
      sku: line.sku,
      qty: line.qty,
      name: item?.name ?? line.sku,
      slug: item?.slug ?? null,
      imageUrl: item?.imageUrl ?? null,
      price: item?.price ?? null,
      currency: item?.currency ?? null,
    };
  });
  const total = subtotal(shown);
  const currency = shown.find((line) => line.currency)?.currency ?? null;

  return (
    <div className="mt-10 max-w-3xl">
      {shown.length === 0 ? (
        <p className="text-body-l text-neutral-500">{emptyLabel}</p>
      ) : (
        <ul className="flex flex-col">
          {shown.map((line) => (
            <li key={line.sku} className="flex gap-4 border-b border-neutral-200 py-5">
              <span className="relative h-20 w-20 shrink-0 overflow-hidden bg-neutral-100">
                <ShopImage src={line.imageUrl} alt="" sizes="80px" />
              </span>
              <div className="min-w-0 flex-1">
                {line.slug ? (
                  <Link href={`/p/${line.slug}`} className="font-serif text-heading-4 no-underline hover:no-underline">
                    {line.name}
                  </Link>
                ) : (
                  <p className="font-serif text-heading-4">{line.name}</p>
                )}
                <p className="mt-1 text-body-s text-neutral-500">{priceLabel(line.price, line.currency)}</p>
                <p className="mt-2 text-body-s">Qty {line.qty}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {shown.length > 0 ? (
        <p className="mt-8 flex items-baseline justify-between text-body-l">
          <span>Subtotal</span>
          <span>{total && currency ? priceLabel(total, currency) : "—"}</span>
        </p>
      ) : null}
      <Button className="mt-6 w-full cursor-not-allowed opacity-60 md:w-auto" disabled>
        {payLabel}
      </Button>
    </div>
  );
}
