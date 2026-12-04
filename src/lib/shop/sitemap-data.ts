import "server-only";

import { defineQuery } from "next-sanity";

import { cms } from "@/lib/cms/client";
import { prisma } from "@/lib/db";
import { HARRIS_TWEED_HREF } from "@/lib/shop/assemble";
import { getCategoryTree } from "@/lib/shop/category";
import { contentPageSlugs } from "@/lib/shop/pages";
import { buildSitemapEntries, type SitemapDocument, type SitemapEntry, type SitemapProduct } from "@/lib/shop/sitemap-entries";

const pageDatesQuery = defineQuery(`*[_type == "page" && defined(slug)]{
  "slug": slug,
  "updatedAt": _updatedAt
}`);

const collectionDatesQuery = defineQuery(`*[_type == "collection" && defined(slug)]{
  "slug": slug,
  "updatedAt": _updatedAt,
  skus
}`);

export async function loadSitemapEntries(): Promise<SitemapEntry[]> {
  const [products, categories, pages, collections] = await Promise.all([
    loadProducts(),
    loadCategories(),
    loadPages(),
    loadCollections(),
  ]);
  return buildSitemapEntries({
    products,
    categories,
    pages,
    collections,
    pageSlugs: contentPageSlugs,
    collectionSlug: HARRIS_TWEED_HREF.slice("/collections/".length),
  });
}

async function loadProducts(): Promise<SitemapProduct[]> {
  try {
    const rows = await prisma.product.findMany({
      where: { status: "ACTIVE", slug: { isNot: null } },
      select: { sku: true, category: true, syncedAt: true, slug: { select: { slug: true } } },
    });
    return rows.flatMap((row) =>
      row.slug ? [{ sku: row.sku, slug: row.slug.slug, category: row.category, syncedAt: row.syncedAt }] : [],
    );
  } catch (error) {
    console.info("Sitemap products unavailable", error instanceof Error ? error.message : "failed");
    return [];
  }
}

async function loadCategories() {
  try {
    return await getCategoryTree();
  } catch (error) {
    console.info("Sitemap categories unavailable", error instanceof Error ? error.message : "failed");
    return [];
  }
}

async function loadPages(): Promise<SitemapDocument[]> {
  try {
    const rows = await cms.fetch<{ slug: string; updatedAt?: string }[]>(
      pageDatesQuery,
      {},
      { next: { tags: ["cms:page"] } },
    );
    return rows.flatMap((row) => {
      const slug = row.slug?.trim().toLowerCase();
      if (!slug) return [];
      return [{ slug, updatedAt: parseDate(row.updatedAt) }];
    });
  } catch (error) {
    console.info("Sitemap pages unavailable", error instanceof Error ? error.message : "failed");
    return [];
  }
}

async function loadCollections(): Promise<SitemapDocument[]> {
  try {
    const rows = await cms.fetch<{ slug: string; updatedAt?: string; skus?: string[] | null }[]>(
      collectionDatesQuery,
      {},
      { next: { tags: ["cms:collection"] } },
    );
    return rows.flatMap((row) => {
      const slug = row.slug?.trim().toLowerCase();
      if (!slug) return [];
      return [{ slug, updatedAt: parseDate(row.updatedAt), skus: (row.skus ?? []).filter(Boolean) }];
    });
  } catch (error) {
    console.info("Sitemap collections unavailable", error instanceof Error ? error.message : "failed");
    return [];
  }
}

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
