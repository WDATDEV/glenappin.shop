import { getPrices } from "@/lib/erp";
import { prisma } from "@/lib/db";
import { chunks, isDecimalString } from "@/lib/sync/batch";
import { logSkuFailure, type PhaseResult } from "@/lib/sync/log";

const BATCH = 50;

export async function syncPrices(options: {
  dryRun: boolean;
}): Promise<PhaseResult> {
  const products = await prisma.product.findMany({ select: { sku: true } });
  let processed = 0;
  let failed = 0;

  for (const batch of chunks(
    products.map((product) => product.sku),
    BATCH,
  )) {
    let page;
    try {
      page = await getPrices(batch);
    } catch (error) {
      failed += batch.length;
      for (const sku of batch) logSkuFailure("prices", sku, error);
      continue;
    }

    if (!page.currency || page.pricesIncludeTax === null) {
      failed += batch.length;
      for (const sku of batch) {
        logSkuFailure("prices", sku, "ERP price list has no currency");
      }
      continue;
    }

    const returned = new Set<string>();
    for (const raw of page.items) {
      const price = parsePrice(raw);
      if (!price) {
        failed += 1;
        logSkuFailure("prices", skuOf(raw), "Price row was not valid");
        continue;
      }
      returned.add(price.sku);
      try {
        if (!options.dryRun) {
          await prisma.price.upsert({
            where: { sku: price.sku },
            create: {
              sku: price.sku,
              price: price.price,
              currency: page.currency,
              includeTax: page.pricesIncludeTax,
              fetchedAt: new Date(),
            },
            update: {
              price: price.price,
              currency: page.currency,
              includeTax: page.pricesIncludeTax,
              fetchedAt: new Date(),
            },
          });
        }
        processed += 1;
      } catch (error) {
        failed += 1;
        logSkuFailure("prices", price.sku, error);
      }
    }

    for (const sku of batch) {
      if (returned.has(sku)) continue;
      failed += 1;
      logSkuFailure("prices", sku, "ERP price response omitted this SKU");
    }
  }

  return { phase: "prices", processed, failed };
}

function parsePrice(
  value: unknown,
): { sku: string; price: string | null } | null {
  if (!value || typeof value !== "object") return null;
  const row = value as { sku?: unknown; price?: unknown };
  if (typeof row.sku !== "string" || row.sku.length === 0) return null;
  if (row.price === null) return { sku: row.sku, price: null };
  if (typeof row.price !== "string" || !isDecimalString(row.price)) return null;
  return { sku: row.sku, price: row.price };
}

function skuOf(value: unknown): string {
  if (value && typeof value === "object" && "sku" in value) {
    const sku = (value as { sku?: unknown }).sku;
    if (typeof sku === "string" && sku.length > 0) return sku;
  }
  return "(unknown)";
}
