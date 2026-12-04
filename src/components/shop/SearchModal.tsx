"use client";

import { FocusTrap } from "focus-trap-react";
import { useEffect, useId, useState } from "react";

import { ShopImage } from "@/components/shop/ShopImage";
import { Button } from "@/components/ui/Button";
import { Link } from "@/components/ui/Link";

type Hit = {
  sku: string;
  name: string;
  href: string;
  priceLabel: string;
  imageUrl: string | null;
};

export function SearchModal({
  open,
  onOpen,
  onClose,
}: {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || (!event.metaKey && !event.ctrlKey)) return;
      event.preventDefault();
      onOpen();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onOpen]);

  useEffect(() => {
    if (open) return;
    setQ("");
    setHits(null);
    setLoading(false);
    setFailed(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const query = q.trim();
    if (!query) {
      setHits(null);
      setLoading(false);
      setFailed(false);
      return;
    }
    setLoading(true);
    setFailed(false);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        if (!response.ok) throw new Error("search failed");
        const data = (await response.json()) as { hits?: Hit[] };
        setHits(Array.isArray(data.hits) ? data.hits.slice(0, 6) : []);
        setLoading(false);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setHits([]);
        setFailed(true);
        setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, q]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  const query = q.trim();
  const resultsHref = `/search?q=${encodeURIComponent(query)}`;

  return (
    <div className="fixed inset-0 z-50 bg-neutral-950/40" onMouseDown={onClose}>
      <FocusTrap
        focusTrapOptions={{
          escapeDeactivates: false,
          clickOutsideDeactivates: false,
          returnFocusOnDeactivate: true,
          initialFocus: "#shop-search",
          fallbackFocus: "#shop-search",
        }}
      >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="mx-auto mt-24 w-full max-w-xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="rounded-sm bg-neutral-0 p-6 shadow-lg">
          <div className="flex items-start justify-between gap-4">
            <h2 id={titleId} className="font-serif text-heading-3">
              Search
            </h2>
            <Button variant="icon" aria-label="Close search" onClick={onClose}>
              <span aria-hidden="true" className="text-2xl leading-none">
                ×
              </span>
            </Button>
          </div>
          <form
            className="mt-6"
            action="/search"
            onSubmit={(event) => {
              event.preventDefault();
              const value = q.trim();
              if (!value) return;
              window.location.assign(`/search?q=${encodeURIComponent(value)}`);
            }}
          >
            <label htmlFor="shop-search" className="text-body-s">
              Search the shop
            </label>
            <input
              id="shop-search"
              name="q"
              type="search"
              value={q}
              placeholder="Bags, caps, tweed"
              autoComplete="off"
              onChange={(event) => setQ(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-sm border border-neutral-200 px-3 text-neutral-950 placeholder:text-neutral-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            />
          </form>
          <div className="mt-4" aria-live="polite">
            {!query ? <p className="text-body-s text-neutral-500">Search for bags, caps, or tweed.</p> : null}
            {query && loading ? <Skeletons /> : null}
            {query && !loading && failed ? (
              <p className="text-body-s text-neutral-500">Search is unavailable right now.</p>
            ) : null}
            {query && !loading && !failed && hits && hits.length === 0 ? (
              <p className="text-body-s text-neutral-500">No matches for “{query}”.</p>
            ) : null}
            {query && !loading && !failed && hits && hits.length > 0 ? (
              <ul className="flex flex-col">
                {hits.map((hit) => (
                  <li key={hit.sku}>
                    <Link href={hit.href} onClick={onClose} className="flex items-center gap-3 py-2 no-underline hover:no-underline">
                      <span className="relative h-14 w-14 shrink-0 overflow-hidden bg-neutral-100">
                        <ShopImage src={hit.imageUrl} alt="" sizes="56px" />
                      </span>
                      <span>
                        <span className="block font-serif text-heading-4">{hit.name}</span>
                        <span className="block text-body-s text-neutral-500">{hit.priceLabel}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            {query && !loading && !failed ? (
              <Link href={resultsHref} onClick={onClose} className="mt-3 inline-flex min-h-11 items-center">
                View all results
              </Link>
            ) : null}
          </div>
        </div>
      </div>
      </FocusTrap>
    </div>
  );
}

function Skeletons() {
  return (
    <ul aria-hidden="true" className="flex flex-col gap-3">
      {Array.from({ length: 6 }, (_, index) => (
        <li key={index} className="flex items-center gap-3">
          <div className="h-14 w-14 animate-pulse bg-neutral-100" />
          <div className="flex-1">
            <div className="h-4 w-2/3 animate-pulse bg-neutral-100" />
            <div className="mt-2 h-3 w-1/4 animate-pulse bg-neutral-100" />
          </div>
        </li>
      ))}
    </ul>
  );
}
