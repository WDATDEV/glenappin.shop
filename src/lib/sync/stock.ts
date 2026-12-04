import { getAvailability } from "@/lib/erp";
import { prisma } from "@/lib/db";
import { chunks, isDecimalString } from "@/lib/sync/batch";
import { logSkuFailure, type PhaseResult } from "@/lib/sync/log";

const BATCH = 50;

export async function syncStock(options: {
  dryRun: boolean;
}): Promise<PhaseResult> {
  const products = await prisma.product.findMany({ select: { sku: true } });
  let processed = 0;
  let failed = 0;

  for (const batch of chunks(
    products.map((product) => product.sku),
    BATCH,
  )) {
    let items: unknown[];
    try {
      items = (await getAvailability(batch)).items;
    } catch (error) {
      failed += batch.length;
      for (const sku of batch) logSkuFailure("stock", sku, error);
      continue;
    }

    const returned = new Set<string>();
    for (const raw of items) {
      const stock = parseStock(raw);
      if (!stock) {
        failed += 1;
        logSkuFailure("stock", skuOf(raw), "Stock row was not valid");
        continue;
      }
      returned.add(stock.sku);
      try {
        if (!options.dryRun) {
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
        }
        processed += 1;
      } catch (error) {
        failed += 1;
        logSkuFailure("stock", stock.sku, error);
      }
    }

    for (const sku of batch) {
      if (returned.has(sku)) continue;
      failed += 1;
      logSkuFailure("stock", sku, "ERP availability response omitted this SKU");
    }
  }

  return { phase: "stock", processed, failed };
}

function parseStock(
  value: unknown,
): { sku: string; tracked: boolean; available: string | null } | null {
  if (!value || typeof value !== "object") return null;
  const row = value as {
    sku?: unknown;
    tracked?: unknown;
    available?: unknown;
  };
  if (typeof row.sku !== "string" || row.sku.length === 0) return null;
  if (typeof row.tracked !== "boolean") return null;
  if (row.available === null) {
    return { sku: row.sku, tracked: row.tracked, available: null };
  }
  if (typeof row.available !== "string" || !isDecimalString(row.available)) {
    return null;
  }
  return { sku: row.sku, tracked: row.tracked, available: row.available };
}

function skuOf(value: unknown): string {
  if (value && typeof value === "object" && "sku" in value) {
    const sku = (value as { sku?: unknown }).sku;
    if (typeof sku === "string" && sku.length > 0) return sku;
  }
  return "(unknown)";
}
