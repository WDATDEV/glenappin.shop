import { NextResponse } from "next/server";

import { priceLabel } from "@/lib/shop/product-view";
import { searchSuggestions } from "@/lib/search/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ hits: [] }, { headers: { "cache-control": "no-store" } });
  if (q.length > 200) return NextResponse.json({ error: "Query is too long" }, { status: 400 });

  try {
    const hits = (await searchSuggestions(q)).map((hit) => ({
      sku: hit.sku,
      name: hit.name,
      href: hit.href,
      priceLabel: priceLabel(hit.price, hit.currency),
      imageUrl: hit.image,
    }));
    return NextResponse.json({ hits }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.info("Search unavailable", error instanceof Error ? error.message : "failed");
    return NextResponse.json({ error: "Search unavailable" }, { status: 503 });
  }
}
