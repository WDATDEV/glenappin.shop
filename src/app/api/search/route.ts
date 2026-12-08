import { NextResponse } from "next/server";

import { loadCatalogue } from "@/lib/crm";
import { toShopProduct } from "@/lib/shop/catalogue";
import { priceLabel, productUrl } from "@/lib/shop/product-view";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ hits: [] }, { headers: { "cache-control": "no-store" } });
  if (q.length > 200) return NextResponse.json({ error: "Query is too long" }, { status: 400 });

  try {
    const catalogue = await loadCatalogue();
    const needle = q.toLowerCase();
    const hits = catalogue.items
      .filter((item) => item.name.toLowerCase().includes(needle) || item.sku.toLowerCase().includes(needle))
      .slice(0, 8)
      .map((item) => {
        const product = toShopProduct(item, catalogue.currency);
        return {
          sku: product.sku,
          name: product.name,
          href: productUrl(product),
          priceLabel: priceLabel(product.price, product.currency),
          imageUrl: product.imageUrl,
        };
      });
    return NextResponse.json({ hits }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.info("Search unavailable", error instanceof Error ? error.message : "failed");
    return NextResponse.json({ error: "Search unavailable" }, { status: 503 });
  }
}
