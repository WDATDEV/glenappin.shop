import { NextResponse } from "next/server";
import { z } from "zod";

import { loadCartCatalog } from "@/lib/cart/catalog";
import { parseQty } from "@/lib/cart/qty";
import { quoteCart } from "@/lib/cart/quote";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  lines: z
    .array(
      z.object({
        sku: z.string().trim().min(1).max(80),
        qty: z.string().trim().min(1).max(20),
      }),
    )
    .max(50),
});

export async function POST(request: Request): Promise<NextResponse> {
  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) return NextResponse.json({ error: "Invalid cart" }, { status: 400 });
  if (parsed.data.lines.some((line) => !parseQty(line.qty))) {
    return NextResponse.json({ error: "Invalid quantity" }, { status: 400 });
  }

  try {
    const catalog = await loadCartCatalog(parsed.data.lines.map((line) => line.sku));
    const lines = await quoteCart(parsed.data.lines, catalog);
    return NextResponse.json({ lines }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.info("Cart validation unavailable", error instanceof Error ? error.message : "failed");
    return NextResponse.json({ error: "Availability unavailable" }, { status: 503 });
  }
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
