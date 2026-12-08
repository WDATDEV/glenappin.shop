"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

import { CartButton } from "@/components/shop/cart/CartButton";
import { CartDrawer } from "@/components/shop/cart/CartDrawer";
import { SearchModal } from "@/components/shop/SearchModal";
import { Button } from "@/components/ui/Button";
import { Link } from "@/components/ui/Link";

const departments = [
  { title: "Clothing", href: "/product-category/Clothing" },
  { title: "Gifts", href: "/product-category/Gifts" },
  { title: "Harris Tweed®", href: "/product-category/Harris%20Tweed" },
  { title: "Clearance", href: "/product-category/Clearance" },
] as const;

export function Header() {
  const home = usePathname() === "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const openSearch = useCallback(() => setSearchOpen(true), []);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 bg-[#0E0E0E80] text-white">
        <div className="mx-auto flex h-[87px] w-full max-w-[1440px] items-center px-5">
          <Link href="/" className="shrink-0 no-underline hover:no-underline">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/header-logo.png" alt="Glen Appin of Scotland" className="h-[42px] w-auto" />
          </Link>
          <nav className="ml-6 hidden min-[768px]:block min-[992px]:ml-[85px]" aria-label="Primary">
            <ul className="flex items-center gap-5">
              {departments.map((department) => (
                <li key={department.href}>
                  <Link href={department.href} className="text-base font-normal text-white no-underline uppercase hover:text-white hover:underline">
                    {department.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-2.5 min-[992px]:gap-[30px]">
            <form action="/search" className="relative hidden h-12 w-[254px] min-[992px]:block">
              <label className="sr-only" htmlFor="header-search">
                What are you looking for?
              </label>
              <input
                id="header-search"
                name="q"
                placeholder="What are you looking for?"
                className="h-12 w-full rounded-full border border-white bg-[#111] pr-14 pl-[18px] text-sm text-white outline-none placeholder:text-white/55"
              />
              <button type="submit" aria-label="Search" className="absolute right-[3px] bottom-[3px] h-[42px] w-[42px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/search-icon.svg" alt="" className="h-[42px] w-[42px]" />
              </button>
            </form>
            <Button variant="icon" className="text-white hover:bg-white/10 min-[992px]:hidden" aria-label="Search" aria-haspopup="dialog" onClick={openSearch}>
              <SearchIcon />
            </Button>
            <Link href="/shop" aria-label="Wishlist" className="hidden h-11 w-11 items-center justify-center text-white no-underline min-[992px]:inline-flex">
              <HeartIcon />
            </Link>
            <CartButton className="text-white hover:bg-white/10" />
            <Link href="/contact-us" aria-label="Account" className="inline-flex h-11 w-11 items-center justify-center text-white no-underline">
              <UserIcon />
            </Link>
            <Link
              href="/shop"
              className="hidden h-[42px] items-center gap-2 bg-[#BF7D00] px-[25px] text-sm font-semibold tracking-[0.1em] text-white no-underline uppercase hover:bg-[#B57A14] hover:text-white hover:no-underline min-[992px]:inline-flex"
            >
              Shop
              <ArrowIcon />
            </Link>
            <Button
              variant="icon"
              className="text-white hover:bg-white/10 min-[992px]:hidden"
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              onClick={() => setMobileOpen((open) => !open)}
            >
              <MenuIcon />
            </Button>
          </div>
        </div>
      </header>
      {home ? null : <div aria-hidden="true" className="h-[87px]" />}
      {mobileOpen ? (
        <Dialog onClose={closeMobile} labelledBy="mobile-navigation-title" full>
          <nav id="mobile-navigation" aria-label="Primary" className="flex h-full flex-col bg-neutral-0">
            <div className="flex items-center justify-between border-b border-neutral-200 px-gutter">
              <h2 id="mobile-navigation-title" className="font-serif text-heading-4">
                Menu
              </h2>
              <Button variant="icon" aria-label="Close menu" onClick={closeMobile}>
                <span aria-hidden="true" className="text-2xl leading-none">×</span>
              </Button>
            </div>
            <ul className="flex flex-col px-gutter py-4">
              {departments.map((department) => (
                <li key={department.href}>
                  <Link href={department.href} className="inline-flex min-h-11 items-center text-body-s font-semibold tracking-[0.12em] no-underline uppercase" onClick={closeMobile}>
                    {department.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/shop" className="inline-flex min-h-11 items-center text-body-s font-semibold tracking-[0.12em] no-underline uppercase" onClick={closeMobile}>
                  Shop
                </Link>
              </li>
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
  full = false,
  children,
}: {
  labelledBy: string;
  onClose: () => void;
  full?: boolean;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDialog(panelRef, onClose);
  return (
    <div className="fixed inset-0 z-50 bg-neutral-950/40" onMouseDown={onClose}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={full ? "h-full w-full" : "mx-auto mt-24 w-full max-w-xl"}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

function useDialog(ref: RefObject<HTMLDivElement | null>, onClose: () => void) {
  useEffect(() => {
    const node = ref.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    node?.querySelector<HTMLElement>("a, button")?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [onClose, ref]);
}

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 17 14" className="h-3.5 w-4">
      <path d="M10.2 0L9.01 1.19L13.77 5.95H0V7.65H13.77L9.01 12.41L10.2 13.6L17 6.8L10.2 0Z" fill="currentColor" />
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
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4">
      <circle cx="11" cy="11" r="6" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 16l4 4" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
      <path d="M12 19s-7-4.4-7-8.5A3.5 3.5 0 0 1 12 8a3.5 3.5 0 0 1 7 2.5C19 14.6 12 19 12 19Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
      <circle cx="12" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5 19c1.4-3 3.8-4.5 7-4.5s5.6 1.5 7 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
