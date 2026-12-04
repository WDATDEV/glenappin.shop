"use client";

import { FocusTrap } from "focus-trap-react";
import { useEffect, useId, useState } from "react";

import { CartLines, CheckoutButton } from "@/components/shop/cart/CartLines";
import { Button } from "@/components/ui/Button";
import { Link } from "@/components/ui/Link";
import { presentLine } from "@/lib/cart/present";
import { subtotal } from "@/lib/cart/qty";
import { useCart } from "@/lib/cart/store";
import type { CartDisplayLine } from "@/lib/cart/types";
import { priceLabel } from "@/lib/shop/product-view";

export function CartDrawer() {
  const isOpen = useCart((state) => state.isOpen);
  const close = useCart((state) => state.close);
  const lines = useCart((state) => state.lines);
  const hydrated = useCart((state) => state.hydrated);
  const setQty = useCart((state) => state.setQty);
  const remove = useCart((state) => state.remove);
  const titleId = useId();
  const [display, setDisplay] = useState<Map<string, CartDisplayLine>>(new Map());
  const [catalog, setCatalog] = useState<"loading" | "ready" | "error">("loading");
  const skuKey = lines.map((line) => line.sku).join("|");

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, close]);

  useEffect(() => {
    if (!hydrated || !isOpen) return;
    const current = useCart.getState().lines;
    if (current.length === 0) {
      setCatalog("ready");
      return;
    }
    const controller = new AbortController();
    setCatalog("loading");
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
        setCatalog("ready");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setCatalog("error");
      });
    return () => controller.abort();
  }, [hydrated, isOpen, skuKey]);

  const shown = lines.map((line) => presentLine(line.qty, display.get(line.sku), undefined, true));
  const total = subtotal(shown);
  const currency = shown.find((line) => line.currency)?.currency ?? null;
  const waiting = lines.some((line) => !display.has(line.sku)) && catalog !== "error";
  const blocked = shown.some((line) => line.blocked) || shown.length === 0;

  return (
    <div
      className={`fixed inset-0 z-50 bg-neutral-950/40 transition-opacity duration-300 motion-reduce:transition-none ${
        isOpen ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
      onMouseDown={close}
      aria-hidden={isOpen ? undefined : true}
    >
      <FocusTrap
        active={isOpen}
        focusTrapOptions={{
          escapeDeactivates: false,
          clickOutsideDeactivates: false,
          returnFocusOnDeactivate: true,
          initialFocus: "#cart-close",
          fallbackFocus: "#cart-close",
        }}
      >
      <div
        role="dialog"
        aria-modal={isOpen}
        aria-labelledby={titleId}
        inert={isOpen ? undefined : true}
        className={`ml-auto flex h-full w-full max-w-md flex-col bg-neutral-0 shadow-lg transition-transform duration-300 ease-out motion-reduce:transition-none ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-gutter">
          <h2 id={titleId} className="font-serif text-heading-4">
            Your bag
          </h2>
          <Button id="cart-close" variant="icon" aria-label="Close cart" onClick={close}>
            <span aria-hidden="true" className="text-2xl leading-none">
              ×
            </span>
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto px-gutter">
          {!hydrated || waiting ? (
            <Skeleton />
          ) : shown.length === 0 ? (
            <p className="py-10 text-body-m text-neutral-500">Your bag is empty.</p>
          ) : (
            <CartLines lines={shown} onQty={setQty} onRemove={remove} onUpdate={() => undefined} />
          )}
        </div>
        {hydrated && !waiting && shown.length > 0 ? (
          <div className="border-t border-neutral-200 px-gutter py-5">
            <p className="flex items-baseline justify-between text-body-m">
              <span>Subtotal</span>
              <span>{total && currency ? priceLabel(total, currency) : "—"}</span>
            </p>
            <div className="mt-4">
              <CheckoutButton disabled={blocked} />
            </div>
            <Link href="/cart" className="mt-3 inline-flex min-h-11 items-center" onClick={close}>
              View bag
            </Link>
          </div>
        ) : null}
      </div>
      </FocusTrap>
    </div>
  );
}

function Skeleton() {
  return (
    <ul aria-busy="true" aria-label="Loading your bag" className="flex flex-col gap-4 py-5">
      {Array.from({ length: 2 }, (_, index) => (
        <li key={index} className="flex gap-4">
          <div className="h-20 w-20 animate-pulse bg-neutral-100" />
          <div className="flex-1">
            <div className="h-5 w-2/3 animate-pulse bg-neutral-100" />
            <div className="mt-2 h-4 w-1/3 animate-pulse bg-neutral-100" />
          </div>
        </li>
      ))}
    </ul>
  );
}
