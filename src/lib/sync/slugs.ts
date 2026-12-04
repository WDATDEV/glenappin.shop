import { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/db";
import { logSkuFailure, type PhaseResult } from "@/lib/sync/log";
import { dedupeSlug, slugFor, slugify } from "@/lib/sync/slug";

export async function syncSlugs(options: {
  dryRun: boolean;
}): Promise<PhaseResult> {
  const products = await prisma.product.findMany({
    select: { sku: true, name: true, attributes: true },
  });
  const existing = await prisma.slug.findMany();
  const taken = new Map(existing.map((row) => [row.slug, row.sku]));
  const bySku = new Map(existing.map((row) => [row.sku, row.slug]));
  let processed = 0;
  let failed = 0;

  for (const product of products) {
    try {
      const attributes = readAttributes(product.attributes);
      const base = slugFor(product.name, attributes) || slugify(product.sku) || "item";
      const next = dedupeSlug(base, product.sku, taken);
      const current = bySku.get(product.sku);
      if (current === next) {
        processed += 1;
        continue;
      }
      if (!options.dryRun) {
        if (current) {
          await prisma.$transaction([
            prisma.redirect.upsert({
              where: { from: current },
              create: { from: current, to: next },
              update: { to: next },
            }),
            prisma.slug.update({
              where: { sku: product.sku },
              data: { slug: next },
            }),
          ]);
          taken.delete(current);
        } else {
          await prisma.slug.create({ data: { slug: next, sku: product.sku } });
        }
      }
      taken.set(next, product.sku);
      bySku.set(product.sku, next);
      processed += 1;
    } catch (error) {
      failed += 1;
      logSkuFailure("slugs", product.sku, error);
    }
  }

  return { phase: "slugs", processed, failed };
}

function readAttributes(
  value: Prisma.JsonValue | null,
): Record<string, string> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const attributes: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "string") attributes[key] = entry;
  }
  return attributes;
}
