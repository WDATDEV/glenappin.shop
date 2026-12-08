import { NextResponse, type NextRequest } from "next/server";

import { prisma } from "@/lib/db";
import { serverEnv } from "@/lib/env";
import { wooProductRedirects } from "@/lib/shop/woo-redirects";

const aliases: Record<string, string> = {
  "/about": "/about-us",
  "/contact": "/contact-us",
  "/shipping": "/shipping-policy",
  "/returns": "/refund-and-return-policy",
  "/faqs": "/frequently-asked-questions-faq",
  "/faq": "/frequently-asked-questions-faq",
};

const CACHE_MS = 60_000;

const cache = new Map<string, { expires: number; to: string | null }>();

void serverEnv;

export async function middleware(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();

  const { pathname } = request.nextUrl;
  const fixed = staticDestination(pathname);
  if (fixed && fixed !== pathname) return NextResponse.redirect(new URL(fixed, request.url), 301);
  const destination = await lookupRedirect(pathname);
  if (!destination || destination === pathname) return NextResponse.next();
  return NextResponse.redirect(new URL(destination, request.url), 301);
}

function staticDestination(pathname: string): string | null {
  const paired = wooProductRedirects[pathname];
  if (paired && paired !== pathname) return paired;
  if (aliases[pathname]) return aliases[pathname];
  if (pathname.startsWith("/p/")) {
    const slug = pathname.slice("/p/".length);
    if (slug) return `/product/${slug}`;
  }
  if (pathname.startsWith("/products/")) {
    const slug = pathname.slice("/products/".length);
    if (slug) return `/product/${slug}`;
  }
  if (pathname.startsWith("/category/")) {
    const rest = pathname.slice("/category/".length);
    if (!rest) return null;
    return `/product-category/${encodeURIComponent(rest.replaceAll("/", " / "))}`;
  }
  return null;
}

async function lookupRedirect(pathname: string): Promise<string | null> {
  const now = Date.now();
  const cached = cache.get(pathname);
  if (cached && cached.expires > now) return cached.to;

  try {
    const row = await prisma.redirect.findUnique({ where: { from: pathname } });
    const to = row?.to ?? null;
    cache.set(pathname, { expires: now + CACHE_MS, to });
    return to;
  } catch (error) {
    console.info("Redirect lookup skipped", error instanceof Error ? error.message : "failed");
    cache.set(pathname, { expires: now + CACHE_MS, to: null });
    return null;
  }
}

export const config = {
  runtime: "nodejs",
  matcher: ["/((?!_next|api|favicon|.*\\..*).*)"],
};
