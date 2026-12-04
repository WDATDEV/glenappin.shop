import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { serverEnv } from "@/lib/env";
import { enqueueErpWebhook } from "@/lib/webhooks/queue";
import { isDeliveryId, isEventName } from "@/lib/webhooks/payload";
import { claimDelivery, releaseDelivery } from "@/lib/webhooks/redis";
import { verifyErpSignature } from "@/lib/webhooks/signature";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request): Promise<NextResponse> {
  const rawBody = await request.text();
  if (rawBody.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  }

  const signature = verifyErpSignature(
    rawBody,
    request.headers.get("x-erp-signature"),
    serverEnv.ERP_WEBHOOK_SECRET,
  );
  if (!signature.ok) {
    const error = signature.status === 400 ? "Stale signature" : "Unauthorized";
    return NextResponse.json({ error }, { status: signature.status });
  }

  const event = request.headers.get("x-erp-event")?.trim() ?? "";
  const delivery = request.headers.get("x-erp-delivery")?.trim() ?? "";
  if (!isEventName(event) || !isDeliveryId(delivery)) {
    return NextResponse.json({ error: "Missing delivery" }, { status: 400 });
  }

  let payload: unknown;
  try {
    payload = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  let claimed = false;
  try {
    claimed = await claimDelivery(delivery);
  } catch (error) {
    console.info("ERP webhook dedupe failed", error instanceof Error ? error.message : "failed");
    return NextResponse.json({ error: "Dedupe unavailable" }, { status: 500 });
  }
  if (!claimed) return new NextResponse(null, { status: 204 });

  try {
    await prisma.webhookDelivery.create({
      data: { id: delivery, type: event, receivedAt: new Date() },
    });
  } catch (error) {
    console.info("ERP webhook receipt failed", error instanceof Error ? error.message : "failed");
    await releaseDelivery(delivery).catch((releaseError: unknown) => {
      console.info(
        "ERP webhook lock release failed",
        releaseError instanceof Error ? releaseError.message : "failed",
      );
    });
    return NextResponse.json({ error: "Receipt failed" }, { status: 500 });
  }

  enqueueErpWebhook({ id: delivery, type: event, payload });
  return new NextResponse(null, { status: 204 });
}
