import { Prisma } from "@/generated/prisma/client";

import { allProducts, type ErpProduct } from "@/lib/erp";
import { prisma } from "@/lib/db";
import { logSkuFailure, type PhaseResult } from "@/lib/sync/log";

const TYPES = new Set(["STOCK", "NON_STOCK", "SERVICE"]);

export async function syncProducts(options: {
  dryRun: boolean;
}): Promise<PhaseResult & { seen: string[] }> {
  const seen = new Set<string>();
  let processed = 0;
  let failed = 0;
  for await (const page of allProducts()) {
    for (const raw of page.items) {
      const product = parseProduct(raw);
      if (!product) {
        failed += 1;
        logSkuFailure("products", skuOf(raw), "Product row was not valid");
        continue;
      }
      seen.add(product.sku);
      try {
        if (!options.dryRun) await upsertProduct(product);
        processed += 1;
      } catch (error) {
        failed += 1;
        logSkuFailure("products", product.sku, error);
      }
    }
  }

  return { phase: "products", processed, failed, seen: [...seen] };
}

/** Full sync only. Incremental runs must not call this. */
export async function discontinueMissing(seen: string[]): Promise<PhaseResult> {
  const present = new Set(seen);
  const rows = await prisma.product.findMany({
    where: { status: { not: "DISCONTINUED" } },
    select: { sku: true },
  });
  let processed = 0;
  let failed = 0;
  for (const row of rows) {
    if (present.has(row.sku)) continue;
    try {
      await prisma.product.update({
        where: { sku: row.sku },
        data: { status: "DISCONTINUED" },
      });
      processed += 1;
    } catch (error) {
      failed += 1;
      logSkuFailure("products", row.sku, error);
    }
  }
  return { phase: "products", processed, failed };
}

async function upsertProduct(product: ErpProduct): Promise<void> {
  const data = {
    name: product.name,
    type: product.type,
    uom: product.uom,
    category: product.category,
    attributes: product.attributes ?? Prisma.DbNull,
    syncedAt: new Date(),
  };
  await prisma.product.upsert({
    where: { sku: product.sku },
    create: { sku: product.sku, ...data },
    update: data,
  });
}

function parseProduct(value: unknown): ErpProduct | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (typeof row.sku !== "string" || row.sku.length === 0) return null;
  if (typeof row.name !== "string" || row.name.length === 0) return null;
  if (typeof row.type !== "string" || !TYPES.has(row.type)) return null;
  if (typeof row.uom !== "string" || row.uom.length === 0) return null;
  if (row.category !== null && typeof row.category !== "string") return null;
  const attributes = parseAttributes(row.attributes);
  if (attributes === undefined) return null;
  return {
    sku: row.sku,
    name: row.name,
    type: row.type as ErpProduct["type"],
    uom: row.uom,
    category: row.category,
    attributes,
  };
}

function parseAttributes(
  value: unknown,
): Record<string, string> | null | undefined {
  if (value === null) return null;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  const attributes: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry !== "string") return undefined;
    attributes[key] = entry;
  }
  return attributes;
}

function skuOf(value: unknown): string {
  if (value && typeof value === "object" && "sku" in value) {
    const sku = (value as { sku?: unknown }).sku;
    if (typeof sku === "string" && sku.length > 0) return sku;
  }
  return "(unknown)";
}
