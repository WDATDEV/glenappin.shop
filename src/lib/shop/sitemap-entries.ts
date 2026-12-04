import { matchesCategory, type CategoryNode } from "@/lib/shop/category-tree";

export type SitemapProduct = {
  slug: string;
  sku: string;
  category: string | null;
  syncedAt: Date;
};

export type SitemapDocument = {
  slug: string;
  updatedAt: Date | null;
  skus?: string[];
};

export type SitemapEntry = {
  path: string;
  lastModified?: Date;
};

const reservedPageSlugs = new Set(["cart", "category", "checkout", "collections", "home", "p", "search"]);

export function buildSitemapEntries(input: {
  products: SitemapProduct[];
  categories: CategoryNode[];
  pages: SitemapDocument[];
  collections: SitemapDocument[];
  pageSlugs: string[];
  collectionSlug: string;
}): SitemapEntry[] {
  const bySku = new Map(input.products.map((product) => [product.sku, product.syncedAt]));
  const homeUpdated = input.pages.find((page) => page.slug === "home")?.updatedAt ?? null;
  const entries: SitemapEntry[] = [
    { path: "/", lastModified: latest([homeUpdated, ...input.products.map((product) => product.syncedAt)]) },
  ];

  const walk = (nodes: CategoryNode[]) => {
    for (const node of nodes) {
      const dates = input.products
        .filter((product) => matchesCategory(product.category, node.path))
        .map((product) => product.syncedAt);
      entries.push({ path: `/category/${node.slugPath}`, lastModified: latest(dates) });
      walk(node.children);
    }
  };
  walk(input.categories);

  for (const product of input.products) {
    entries.push({ path: `/p/${product.slug}`, lastModified: product.syncedAt });
  }

  const pageSlugs = new Set(
    [...input.pageSlugs, ...input.pages.map((page) => page.slug)]
      .map((slug) => slug.trim().toLowerCase())
      .filter((slug) => slug.length > 0 && !reservedPageSlugs.has(slug)),
  );
  const pageDates = new Map(input.pages.map((page) => [page.slug, page.updatedAt]));
  for (const slug of [...pageSlugs].sort()) {
    entries.push({ path: `/${slug}`, lastModified: pageDates.get(slug) ?? undefined });
  }

  const collections = input.collections.some((item) => item.slug === input.collectionSlug)
    ? input.collections
    : [...input.collections, { slug: input.collectionSlug, updatedAt: null, skus: [] }];
  const collectionDates = collections.map((collection) => collectionDate(collection, bySku));
  const collectionsPage = pageDates.get("collections") ?? null;
  entries.push({ path: "/collections", lastModified: latest([collectionsPage, ...collectionDates]) });
  for (const collection of [...collections].sort((left, right) => left.slug.localeCompare(right.slug))) {
    entries.push({
      path: `/collections/${collection.slug}`,
      lastModified: collectionDate(collection, bySku),
    });
  }

  return dedupe(entries);
}

function collectionDate(collection: SitemapDocument, bySku: Map<string, Date>): Date | undefined {
  const skuDates = (collection.skus ?? []).flatMap((sku) => {
    const date = bySku.get(sku);
    return date ? [date] : [];
  });
  return latest([collection.updatedAt, ...skuDates]);
}

function latest(dates: (Date | null | undefined)[]): Date | undefined {
  const valid = dates.filter((date): date is Date => date instanceof Date && !Number.isNaN(date.getTime()));
  if (valid.length === 0) return undefined;
  return valid.reduce((max, date) => (date > max ? date : max));
}

function dedupe(entries: SitemapEntry[]): SitemapEntry[] {
  const byPath = new Map<string, SitemapEntry>();
  for (const entry of entries) {
    const current = byPath.get(entry.path);
    if (!current) {
      byPath.set(entry.path, entry);
      continue;
    }
    byPath.set(entry.path, {
      path: entry.path,
      lastModified: latest([current.lastModified, entry.lastModified]),
    });
  }
  return [...byPath.values()];
}
