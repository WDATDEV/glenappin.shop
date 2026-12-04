import { NextResponse, type NextRequest } from "next/server";

import { prisma } from "@/lib/db";
import { serverEnv } from "@/lib/env";

const CACHE_MS = 60_000;

const cache = new Map<string, { expires: number; to: string | null }>();

void serverEnv;

export async function middleware(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();

  const { pathname } = request.nextUrl;
  const destination = await lookupRedirect(pathname);
  if (!destination || destination === pathname) return NextResponse.next();
  return NextResponse.redirect(new URL(destination, request.url), 301);
}

async function lookupRedirect(pathname: string): Promise<string | null> {
  const now = Date.now();
  const cached = cache.get(pathname);
  if (cached && cached.expires > now) return cached.to;

  const row = await prisma.redirect.findUnique({ where: { from: pathname } });
  const to = row?.to ?? null;
  cache.set(pathname, { expires: now + CACHE_MS, to });
  return to;
}

export const config = {
  runtime: "nodejs",
  matcher: ["/((?!_next|api|favicon|.*\\..*).*)"],
};
