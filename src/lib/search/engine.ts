import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { Meilisearch, type EnqueuedTaskPromise, type Task } from "meilisearch";
import { defineQuery } from "next-sanity";

import { cms } from "@/lib/cms/client";
import { prisma } from "@/lib/db";
import { serverEnv } from "@/lib/env";
import type { HomeProduct } from "@/lib/shop/assemble";
import { searchDocument, type ContentSource, type ProductDocument } from "@/lib/search/documents";
import {
  PRODUCT_INDEX,
  hasSearch,
  parseSearchQuery,
  productIndexSettings,
  readFacets,
  searchFilter,
  type SearchFacet,
  type SearchQuery,
} from "@/lib/search/query";

const contentQuery = defineQuery(`*[_type == "productContent" && sku in $skus]{
  sku,
  title,
  shortDescription,
  longDescription,
  "image": images[0].asset->url
}`);

type ContentRow = ContentSource & { sku: string };

type CatalogRow = {
  sku: string;
  name: string;
  slug: string;
  category: string | null;
  attributes: Prisma.JsonValue | null;
  description: string | null;
  price: string | null;
  currency: string | null;
  tracked: boolean | null;
  available: string | null;
};

export type SearchPageData = {
  query: SearchQuery;
  products: HomeProduct[];
  facets: SearchFacet[];
  total: number;
};

let client: Meilisearch | null = null;

function meili(): Meilisearch {
  client ??= new Meilisearch({
    host: serverEnv.MEILISEARCH_HOST,
    apiKey: serverEnv.MEILISEARCH_API_KEY,
  });
  return client;
}

export async function indexCatalog(): Promise<number> {
  const index = await readyIndex();
  const documents = await loadDocuments();
  if (documents.length > 0) {
    await finish(index.addDocuments(documents, { primaryKey: "sku" }));
  }
  await deleteStale(index, new Set(documents.map((document) => document.sku)));
  return documents.length;
}

export async function indexSkus(skus: string[]): Promise<{ indexed: number; removed: number }> {
  const wanted = [...new Set(skus.map((sku) => sku.trim()).filter(Boolean))];
  if (wanted.length === 0) return { indexed: 0, removed: 0 };
  const index = await readyIndex();
  const documents = await loadDocuments(wanted);
  const found = new Set(documents.map((document) => document.sku));
  const missing = wanted.filter((sku) => !found.has(sku));
  if (documents.length > 0) await finish(index.updateDocuments(documents, { primaryKey: "sku" }));
  if (missing.length > 0) await finish(index.deleteDocuments(missing));
  return { indexed: documents.length, removed: missing.length };
}

export async function searchSuggestions(q: string): Promise<
  { sku: string; name: string; href: string; price: string | null; currency: string | null; image: string | null }[]
> {
  const query = q.trim().slice(0, 200);
  if (!query) return [];
  const index = meili().index<ProductDocument>(PRODUCT_INDEX);
  const result = await index.search(query, {
    limit: 6,
    attributesToRetrieve: ["sku", "slug", "name", "price", "currency", "image"],
  });
  return result.hits.flatMap((hit) => {
    if (!hit.sku || !hit.slug || !hit.name) return [];
    return [
      {
        sku: hit.sku,
        name: hit.name,
        href: `/p/${hit.slug}`,
        price: hit.price ?? null,
        currency: hit.currency ?? null,
        image: hit.image ?? null,
      },
    ];
  });
}

export async function getSearchPage(
  input: Record<string, string | string[] | undefined> | URLSearchParams,
): Promise<SearchPageData> {
  const query = parseSearchQuery(input);
  if (!hasSearch(query)) return { query, products: [], facets: [], total: 0 };
  const index = meili().index<ProductDocument>(PRODUCT_INDEX);
  const filter = searchFilter(query);
  const result = await index.search(query.q, {
    filter,
    facets: ["category", "attributes.*"],
    limit: 24,
    attributesToRetrieve: ["sku", "slug", "name", "price", "currency", "image"],
  });
  return {
    query,
    products: await cardsFor(result.hits),
    facets: readFacets(result.facetDistribution),
    total: result.estimatedTotalHits ?? result.hits.length,
  };
}

async function readyIndex() {
  const client = meili();
  try {
    await client.getIndex(PRODUCT_INDEX);
  } catch {
    await finish(client.createIndex(PRODUCT_INDEX, { primaryKey: "sku" }));
  }
  const index = client.index<ProductDocument>(PRODUCT_INDEX);
  await finish(index.updateSettings({ ...productIndexSettings }));
  return index;
}

async function loadDocuments(skus?: string[]): Promise<ProductDocument[]> {
  if (skus && skus.length === 0) return [];
  const rows = await prisma.$queryRaw<CatalogRow[]>`
    SELECT p.sku, p.name, p.category, p.attributes, p.description,
      sl.slug, pr.price, pr.currency, st.tracked, st.available
    FROM "Product" p
    INNER JOIN "Slug" sl ON sl.sku = p.sku
    LEFT JOIN "Price" pr ON pr.sku = p.sku
    LEFT JOIN "Stock" st ON st.sku = p.sku
    WHERE p.status = 'ACTIVE'
      ${skus ? Prisma.sql`AND p.sku IN (${Prisma.join(skus)})` : Prisma.empty}
    ORDER BY p.sku ASC
  `;
  const content = await loadContent(rows.map((row) => row.sku));
  return rows.map((row) => searchDocument(row, content.get(row.sku)));
}

async function loadContent(skus: string[]): Promise<Map<string, ContentRow>> {
  const map = new Map<string, ContentRow>();
  if (skus.length === 0) return map;
  try {
    for (let offset = 0; offset < skus.length; offset += 100) {
      const rows = await cms.fetch<ContentRow[]>(
        contentQuery,
        { skus: skus.slice(offset, offset + 100) },
        { cache: "no-store" },
      );
      for (const row of rows) map.set(row.sku, row);
    }
  } catch (error) {
    console.info("Search CMS unavailable", error instanceof Error ? error.message : "failed");
  }
  return map;
}

async function cardsFor(hits: ProductDocument[]): Promise<HomeProduct[]> {
  if (hits.length === 0) return [];
  const skus = hits.map((hit) => hit.sku);
  const rows = await prisma.$queryRaw<CatalogRow[]>`
    SELECT p.sku, p.name, p.category, p.attributes, p.description,
      sl.slug, pr.price, pr.currency, st.tracked, st.available
    FROM "Product" p
    INNER JOIN "Slug" sl ON sl.sku = p.sku
    LEFT JOIN "Price" pr ON pr.sku = p.sku
    LEFT JOIN "Stock" st ON st.sku = p.sku
    WHERE p.sku IN (${Prisma.join(skus)})
  `;
  const bySku = new Map(rows.map((row) => [row.sku, row]));
  return hits.flatMap((hit) => {
    const row = bySku.get(hit.sku);
    if (!row) return [];
    const name = hit.name || row.name;
    return [
      {
        sku: row.sku,
        name,
        slug: row.slug,
        imageUrl: hit.image,
        imageAlt: name,
        hoverImageUrl: null,
        hoverImageAlt: name,
        price: row.price,
        currency: row.currency,
        tracked: row.tracked ?? false,
        available: row.available,
      },
    ];
  });
}

async function deleteStale(
  index: ReturnType<Meilisearch["index"]>,
  keep: Set<string>,
) {
  const stale: string[] = [];
  let offset = 0;
  for (;;) {
    const page = await index.getDocuments<{ sku: string }>({ limit: 1000, offset, fields: ["sku"] });
    for (const document of page.results) {
      if (document.sku && !keep.has(document.sku)) stale.push(document.sku);
    }
    offset += page.results.length;
    if (page.results.length < 1000) break;
  }
  if (stale.length > 0) await finish(index.deleteDocuments(stale));
}

async function finish(task: EnqueuedTaskPromise): Promise<Task> {
  const done = await task.waitTask({ timeout: 60_000 });
  if (done.status !== "succeeded") {
    throw new Error(done.error?.message ?? `Meilisearch task ${done.status}`);
  }
  return done;
}
