import { revalidateTag } from "next/cache";

import { prisma } from "@/lib/db";
import { getAvailability } from "@/lib/erp";
import { chunks, isDecimalString } from "@/lib/sync/batch";
import { stockSkus } from "@/lib/webhooks/payload";
import { releaseDelivery } from "@/lib/webhooks/redis";

export type ErpWebhookJob = {
  id: string;
  type: string;
  payload: unknown;
};

export async function processErpDelivery(job: ErpWebhookJob): Promise<void> {
  try {
    switch (job.type) {
      case "stock.changed":
        await applyStockChanged(job.payload);
        break;
      case "order.updated":
      case "order.shipped":
      case "order.cancelled":
        // TODO: order.updated / order.shipped / order.cancelled once checkout exists.
        console.info(`ERP webhook ${job.type} ignored until checkout exists`);
        break;
      default:
        console.info(`ERP webhook ${job.type} ignored`);
    }
    await prisma.webhookDelivery.update({
      where: { id: job.id },
      data: { processedAt: new Date() },
    });
  } catch (error) {
    console.info(
      "ERP webhook processing failed",
      error instanceof Error ? error.message : "failed",
    );
    try {
      await releaseDelivery(job.id);
    } catch (releaseError) {
      console.info(
        "ERP webhook lock release failed",
        releaseError instanceof Error ? releaseError.message : "failed",
      );
    }
  }
}

async function applyStockChanged(payload: unknown): Promise<void> {
  const skus = stockSkus(payload);
  if (skus.length === 0) {
    console.info("ERP stock.changed had no SKUs");
    return;
  }

  const updated: string[] = [];
  for (const batch of chunks(skus, 50)) {
    const items = (await getAvailability(batch)).items;
    const known = await prisma.product.findMany({
      where: { sku: { in: batch } },
      select: { sku: true },
    });
    const knownSkus = new Set(known.map((row) => row.sku));
    const returned = new Set<string>();

    for (const raw of items) {
      const stock = parseStock(raw);
      if (!stock) {
        console.info("ERP availability row was not valid", skuOf(raw));
        continue;
      }
      returned.add(stock.sku);
      if (!knownSkus.has(stock.sku)) {
        console.info("ERP stock.changed skipped an unknown SKU", stock.sku);
        continue;
      }
      await prisma.stock.upsert({
        where: { sku: stock.sku },
        create: {
          sku: stock.sku,
          tracked: stock.tracked,
          available: stock.available,
          fetchedAt: new Date(),
        },
        update: {
          tracked: stock.tracked,
          available: stock.available,
          fetchedAt: new Date(),
        },
      });
      revalidateTag(`product:${stock.sku}`);
      updated.push(stock.sku);
    }

    for (const sku of batch) {
      if (!returned.has(sku)) console.info("ERP availability omitted a SKU", sku);
    }
  }

  if (updated.length > 0) revalidateTag("stock");
}

function parseStock(
  value: unknown,
): { sku: string; tracked: boolean; available: string | null } | null {
  if (!value || typeof value !== "object") return null;
  const row = value as { sku?: unknown; tracked?: unknown; available?: unknown };
  if (typeof row.sku !== "string" || row.sku.length === 0) return null;
  if (typeof row.tracked !== "boolean") return null;
  if (row.available === null) return { sku: row.sku, tracked: row.tracked, available: null };
  if (typeof row.available !== "string" || !isDecimalString(row.available)) return null;
  return { sku: row.sku, tracked: row.tracked, available: row.available };
}

function skuOf(value: unknown): string {
  if (value && typeof value === "object" && "sku" in value) {
    const sku = (value as { sku?: unknown }).sku;
    if (typeof sku === "string" && sku.length > 0) return sku;
  }
  return "(unknown)";
}
