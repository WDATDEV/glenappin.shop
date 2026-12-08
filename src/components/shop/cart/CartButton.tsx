"use client";

import { useEffect, useRef, useState } from "react";

import { countItems } from "@/lib/cart/qty";
import { useCart } from "@/lib/cart/store";
import { Button } from "@/components/ui/Button";

export function CartButton({ className = "" }: { className?: string }) {
  const toggle = useCart((state) => state.toggle);
  const isOpen = useCart((state) => state.isOpen);
  const lines = useCart((state) => state.lines);
  const hydrated = useCart((state) => state.hydrated);
  useEffect(() => {
    void useCart.persist.rehydrate();
  }, []);

  const count = hydrated ? countItems(lines) : "";
  const label =
    count && count !== "0" ? `Open cart, ${count} ${count === "1" ? "item" : "items"}` : "Open cart";
  const [announcement, setAnnouncement] = useState("");
  const previous = useRef<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    const next = count && count !== "0" ? count : "0";
    if (previous.current !== null && previous.current !== next) {
      setAnnouncement(next === "0" ? "Bag updated. Your bag is empty." : `Bag updated. ${next} ${next === "1" ? "item" : "items"}.`);
    }
    previous.current = next;
  }, [hydrated, count]);

  return (
    <span className="relative">
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
      <Button variant="icon" className={className} aria-label={label} aria-expanded={isOpen} aria-haspopup="dialog" onClick={toggle}>
        <CartIcon />
      </Button>
      {count && count !== "0" ? (
        <span className="pointer-events-none absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-neutral-950 px-1 text-[0.65rem] leading-none text-neutral-0">
          {count}
        </span>
      ) : null}
    </span>
  );
}

function CartIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
      <path d="M6 7h15l-1.5 9h-12L5 4H2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="9" cy="20" r="1.2" fill="currentColor" />
      <circle cx="17" cy="20" r="1.2" fill="currentColor" />
    </svg>
  );
}
