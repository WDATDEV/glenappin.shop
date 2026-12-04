import { Client } from "pg";

import { buildRedirectIndex, decideRedirect, type RedirectIndex } from "@/lib/shop/redirects";

const CACHE_MS = 30_000;

let cached: { expires: number; index: RedirectIndex } | null = null;

export function isRedirectCandidate(method: string, pathname: string): boolean {
  if (method !== "GET") return false;
  if (pathname.startsWith("/api/") || pathname.startsWith("/_next/")) return false;
  const leaf = pathname.split("/").pop() ?? "";
  return !leaf.includes(".");
}

export async function lookupRedirect(connectionString: string, pathname: string): Promise<string | null> {
  const index = await loadIndex(connectionString);
  if (!index) return null;
  return decideRedirect(pathname, index);
}

async function loadIndex(connectionString: string): Promise<RedirectIndex | null> {
  if (cached && cached.expires > Date.now()) return cached.index;
  const client = new Client({ connectionString });
  try {
    await client.connect();
    const redirects = await client.query<{ from: string; to: string }>(`SELECT "from", "to" FROM "Redirect"`);
    const slugs = await client.query<{ slug: string }>(`SELECT slug FROM "Slug"`);
    const categories = await client.query<{ category: string | null }>(
      `SELECT DISTINCT category FROM "Product" WHERE status = 'ACTIVE' AND category IS NOT NULL`,
    );
    const index = buildRedirectIndex(
      redirects.rows,
      slugs.rows.map((row) => row.slug),
      categories.rows.flatMap((row) => (row.category ? [row.category] : [])),
    );
    cached = { expires: Date.now() + CACHE_MS, index };
    return index;
  } catch (error) {
    console.info("Redirect lookup unavailable", error instanceof Error ? error.message : "failed");
    return cached?.index ?? null;
  } finally {
    await client.end().catch(() => undefined);
  }
}
