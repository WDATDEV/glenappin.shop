"use client";

import { useEffect, useId, useState } from "react";

import { useCart } from "@/lib/cart/store";
import { Button } from "@/components/ui/Button";

export function AddToCartButton({
  sku,
  qty,
  disabled,
  label = "Add to cart",
}: {
  sku: string;
  qty: string;
  disabled: boolean;
  label?: string;
}) {
  const add = useCart((state) => state.add);
  const open = useCart((state) => state.open);
  const [toast, setToast] = useState(false);
  const toastId = useId();

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(false), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return (
    <>
      <Button
        className="mt-8 w-full disabled:cursor-not-allowed disabled:opacity-60 md:w-auto"
        disabled={disabled}
        onClick={() => {
          add(sku, qty);
          open();
          setToast(true);
        }}
      >
        {label}
      </Button>
      {toast ? (
        <p
          id={toastId}
          role="status"
          className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 bg-neutral-950 px-4 py-3 text-body-s text-neutral-0 shadow-lg"
        >
          Added to your bag
        </p>
      ) : null}
    </>
  );
}
