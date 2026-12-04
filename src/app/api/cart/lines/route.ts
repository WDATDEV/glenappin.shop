import { NextResponse } from "next/server";
import { z } from "zod";

import { loadCartCatalog } from "@/lib/cart/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  skus: z.array(z.string().trim().min(1).max(80)).max(50),
});

export async function POST(request: Request): Promise<NextResponse> {
  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) return NextResponse.json({ error: "Invalid cart" }, { status: 400 });
  const lines = await loadCartCatalog(parsed.data.skus);
  return NextResponse.json({ lines }, { headers: { "cache-control": "no-store" } });
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
