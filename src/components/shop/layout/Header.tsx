"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";

import { CartButton } from "@/components/shop/cart/CartButton";
import { CartDrawer } from "@/components/shop/cart/CartDrawer";
import { MegaMenu } from "@/components/shop/layout/MegaMenu";
import { SearchModal } from "@/components/shop/SearchModal";
import { Button } from "@/components/ui/Button";
import { Link } from "@/components/ui/Link";
import type { ShopColumn } from "@/lib/catalog/categories";

const pages = [
  { href: "/collections", label: "Collections" },
  { href: "/about", label: "About" },
  { href: "/journal", label: "Journal" },
] as const;

export function Header({ columns }: { columns: ShopColumn[] }) {
  const [scrolled, setScrolled] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const shopMenuId = useId();
  const shopRef = useRef<HTMLDivElement>(null);
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const openSearch = useCallback(() => setSearchOpen(true), []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!shopOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setShopOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shopOpen]);

  function closeShopIfLeft(next: EventTarget | null) {
    if (!shopRef.current?.contains(next as Node | null)) setShopOpen(false);
  }

  return (
    <>
    <header
      className={`sticky top-0 z-40 border-b border-neutral-200 ${
        scrolled ? "bg-neutral-0/80 shadow-sm backdrop-blur-md" : "bg-neutral-0"
      }`}
    >
      <div className="relative mx-auto flex min-h-20 w-full max-w-container items-center justify-center px-gutter py-4">
        <Button
          variant="icon"
          className="absolute left-3 md:hidden"
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          onClick={() => setMobileOpen((open) => !open)}
        >
          <MenuIcon />
        </Button>
        <Link href="/" className="flex flex-col items-center gap-1 no-underline hover:no-underline">
          <Crest />
          <span className="font-serif text-[1.15rem] leading-none tracking-[0.22em] uppercase md:text-heading-4 md:tracking-[0.28em]">
            Glen Appin
          </span>
          <span className="text-[0.65rem] tracking-[0.32em] text-neutral-500 uppercase">
            of Scotland
          </span>
        </Link>
        <div className="absolute right-3 flex items-center">
          <Button variant="icon" aria-label="Search" aria-haspopup="dialog" onClick={openSearch}>
            <SearchIcon />
          </Button>
          <CartButton />
        </div>
      </div>

      <nav className="hidden border-t border-neutral-200 md:block" aria-label="Primary">
        <div
          ref={shopRef}
          className="relative"
          onBlur={(event) => closeShopIfLeft(event.relatedTarget)}
        >
          <ul className="mx-auto flex w-full max-w-container items-center justify-center gap-8 px-gutter">
            <li>
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-sm text-body-xs font-semibold tracking-[0.16em] uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                aria-expanded={shopOpen}
                aria-controls={shopMenuId}
                onClick={() => setShopOpen((open) => !open)}
              >
                Shop
              </button>
            </li>
            {pages.map((page) => (
              <li key={page.href}>
                <Link
                  href={page.href}
                  className="inline-flex min-h-11 items-center text-body-xs font-semibold tracking-[0.16em] no-underline uppercase hover:no-underline"
                >
                  {page.label}
                </Link>
              </li>
            ))}
          </ul>
          {shopOpen ? (
            <div role="region" aria-label="Shop">
              <MegaMenu id={shopMenuId} columns={columns} />
            </div>
          ) : null}
        </div>
      </nav>
    </header>

      {mobileOpen ? (
        <Dialog
          onClose={closeMobile}
          labelledBy="mobile-navigation-title"
          full
        >
          <nav id="mobile-navigation" aria-label="Primary" className="flex h-full flex-col bg-neutral-0">
            <div className="flex items-center justify-between border-b border-neutral-200 px-gutter">
              <h2 id="mobile-navigation-title" className="font-serif text-heading-4">
                Menu
              </h2>
              <Button variant="icon" aria-label="Close menu" onClick={closeMobile}>
                <span aria-hidden="true" className="text-2xl leading-none">
                  ×
                </span>
              </Button>
            </div>
            <ul className="flex flex-col px-gutter py-4">
              <li>
                <Link href="/shop" className="inline-flex min-h-11 items-center text-body-s font-semibold tracking-[0.14em] no-underline uppercase" onClick={() => setMobileOpen(false)}>
                  Shop
                </Link>
                <ul className="mb-2 ml-3 flex flex-col">
                  {columns.map((column) => (
                    <li key={column.title}>
                      <Link href={column.href} className="inline-flex min-h-11 items-center text-body-s no-underline" onClick={() => setMobileOpen(false)}>
                        {column.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
              {pages.map((page) => (
                <li key={page.href}>
                  <Link href={page.href} className="inline-flex min-h-11 items-center text-body-s font-semibold tracking-[0.14em] no-underline uppercase" onClick={() => setMobileOpen(false)}>
                    {page.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Dialog>
      ) : null}

      <SearchModal open={searchOpen} onOpen={openSearch} onClose={closeSearch} />
      <CartDrawer />
    </>
  );
}

function Dialog({
  labelledBy,
  onClose,
  align = "center",
  full = false,
  children,
}: {
  labelledBy: string;
  onClose: () => void;
  align?: "center" | "end";
  full?: boolean;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDialog(true, panelRef, onClose);
  const panelClass = full
    ? "h-full w-full"
    : align === "end"
      ? "ml-auto h-full w-full max-w-md"
      : "mx-auto mt-24 w-full max-w-xl";

  return (
    <div className="fixed inset-0 z-50 bg-neutral-950/40" onMouseDown={onClose}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={panelClass}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

function useDialog(active: boolean, ref: RefObject<HTMLDivElement | null>, onClose: () => void) {
  useEffect(() => {
    if (!active) return;
    const node = ref.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function focusable() {
      if (!node) return [];
      return [...node.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled]), textarea, select")];
    }

    focusable()[0]?.focus();
    node?.querySelector<HTMLElement>("[data-autofocus]")?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [active, onClose, ref]);
}

function Crest() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 28" className="h-6 w-10 text-neutral-950">
      <path
        d="M24 26c8-6 14-10 18-16-4 1-7 0-10-3 1 4-1 7-4 9-2-5-4-9-8-12-4 3-6 7-8 12-3-2-5-5-4-9-3 3-6 4-10 3 4 6 10 10 18 16Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
      <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
      <circle cx="11" cy="11" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M16 16l4 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
