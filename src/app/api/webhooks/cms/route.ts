import { NextResponse } from "next/server";

import { sanitySignatureValid, webhookSkus } from "@/lib/cms/webhook";
import { serverEnv } from "@/lib/env";
import { indexSkus } from "@/lib/search/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<NextResponse> {
  const body = await request.text();
  if (body.length > 1_000_000) {
    return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  }
  if (!sanitySignatureValid(body, request.headers.get("sanity-webhook-signature"), serverEnv.SANITY_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let parsed: unknown;
  try {
    parsed = body ? JSON.parse(body) : {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const skus = webhookSkus(parsed);
  if (skus.length === 0) return NextResponse.json({ indexed: 0, removed: 0 });

  try {
    const result = await indexSkus(skus);
    return NextResponse.json(result);
  } catch (error) {
    console.info("Search reindex failed", error instanceof Error ? error.message : "failed");
    return NextResponse.json({ error: "Reindex failed" }, { status: 500 });
  }
}
