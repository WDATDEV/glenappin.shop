import { allSyncItems } from "@/lib/erp";
import { prisma } from "@/lib/db";
import { isDecimalString } from "@/lib/sync/batch";
import { logSkuFailure, type PhaseResult } from "@/lib/sync/log";
import { watermarkFrom } from "@/lib/sync/watermark";

const ITEMS_SINCE = "items.since";
const STATUSES = new Set(["ACTIVE", "DISCONTINUED"]);

type SyncItem = {
  sku: string;
  description: string | null;
  status: "ACTIVE" | "DISCONTINUED";
  weightKg: string | null;
  updatedAt: Date;
};

export async function readItemsSince(): Promise<string | null> {
  const row = await prisma.syncState.findUnique({ where: { key: ITEMS_SINCE } });
  return row?.value ?? null;
}

export async function syncItems(options: {
  full: boolean;
  dryRun: boolean;
}): Promise<PhaseResult> {
  const since = options.full ? null : await readItemsSince();
  let processed = 0;
  let failed = 0;
  const updatedAts: Date[] = [];

  for await (const page of allSyncItems(since ?? undefined)) {
    for (const raw of page.items) {
      const item = parseSyncItem(raw);
      if (!item) {
        failed += 1;
        logSkuFailure("items", skuOf(raw), "Sync item was not valid");
        continue;
      }
      updatedAts.push(item.updatedAt);
      try {
        if (!options.dryRun) {
          const existing = await prisma.product.findUnique({
            where: { sku: item.sku },
            select: { sku: true },
          });
          if (existing) {
            await prisma.product.update({
              where: { sku: item.sku },
              data: {
                description: item.description,
                status: item.status,
                weightKg: item.weightKg,
                erpUpdatedAt: item.updatedAt,
              },
            });
          }
        }
        processed += 1;
      } catch (error) {
        failed += 1;
        logSkuFailure("items", item.sku, error);
      }
    }
  }

  if (!options.dryRun) {
    await prisma.syncState.upsert({
      where: { key: ITEMS_SINCE },
      create: { key: ITEMS_SINCE, value: watermarkFrom(updatedAts) },
      update: { value: watermarkFrom(updatedAts) },
    });
  }

  return { phase: "items", processed, failed };
}

function parseSyncItem(value: unknown): SyncItem | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (typeof row.sku !== "string" || row.sku.length === 0) return null;
  if (row.description !== null && typeof row.description !== "string") return null;
  if (typeof row.status !== "string" || !STATUSES.has(row.status)) return null;
  if (row.weightKg !== null && typeof row.weightKg !== "string") return null;
  if (typeof row.weightKg === "string" && !isDecimalString(row.weightKg)) {
    return null;
  }
  if (typeof row.updatedAt !== "string") return null;
  const updatedAt = new Date(row.updatedAt);
  if (Number.isNaN(updatedAt.getTime())) return null;
  return {
    sku: row.sku,
    description: row.description,
    status: row.status as SyncItem["status"],
    weightKg: row.weightKg,
    updatedAt,
  };
}

function skuOf(value: unknown): string {
  if (value && typeof value === "object" && "sku" in value) {
    const sku = (value as { sku?: unknown }).sku;
    if (typeof sku === "string" && sku.length > 0) return sku;
  }
  return "(unknown)";
}
