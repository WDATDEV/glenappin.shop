import "server-only";

import { cache } from "react";
import { unstable_cache } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { defineQuery } from "next-sanity";

import { cms } from "@/lib/cms/client";
import { getCategoryContent } from "@/lib/cms/queries";
import { prisma } from "@/lib/db";
import type { HomeProduct } from "@/lib/shop/assemble";
import {
  categoryDescendantLikePattern,
  categoryLikePattern,
  findCategory,
  foldCategoryTree,
  matchesCategory,
  parseCategorySearch,
  type CategoryFacet,
  type CategoryNode,
  type CategoryQuery,
  type CategorySort,
} from "@/lib/shop/category-tree";
import { buildRedirectIndex, decideRedirect } from "@/lib/shop/redirects";

const DECIMAL = "^-?(?:0|[1-9][0-9]*)(?:[.][0-9]+)?$";

const featuredSkuQuery = defineQuery(`*[_type == "productContent" && featured == true].sku`);

export type { CategoryFacet } from "@/lib/shop/category-tree";

export type CategoryPageData = {
  node: CategoryNode;
  crumbs: { name: string; href: string }[];
  children: { name: string; href: string; productCount: number }[];
  title: string;
  description: string | null;
  imageUrl: string | null;
  imageAlt: string;
  seo: { title: string; description: string; ogImageUrl: string | null };
  products: HomeProduct[];
  facets: CategoryFacet[];
  total: number;
};

type ProductRow = {
  sku: string;
  name: string;
  category: string | null;
  slug: string;
  price: string | null;
  currency: string | null;
  tracked: boolean | null;
  available: string | null;
};

type FacetRow = {
  name: string;
  value: string;
  count: number;
};

async function readCategoryCounts(): Promise<{ category: string; count: number }[]> {
  const rows = await prisma.product.groupBy({
    by: ["category"],
    where: { status: "ACTIVE", category: { not: null } },
    _count: { _all: true },
  });
  return rows.flatMap((row) =>
    row.category ? [{ category: row.category, count: row._count._all }] : [],
  );
}

export const getCategoryTree = unstable_cache(
  async () => foldCategoryTree(await readCategoryCounts()),
  ["category-tree"],
  { revalidate: 300, tags: ["catalog:categories"] },
);

export const getCategoryPage = cache(async function getCategoryPage(
  slugPath: string,
  searchKey = "",
): Promise<CategoryPageData | null> {
  const tree = await getCategoryTree();
  const node = findCategory(tree, slugPath);
  if (!node) return null;

  const query = parseCategorySearch(new URLSearchParams(searchKey));
  const [content, facets, total, featuredSkus] = await Promise.all([
    loadContent(node.path),
    readFacets(node.path),
    readTotal(node.path),
    query.sort === "featured" ? loadFeaturedSkus() : Promise.resolve([]),
  ]);
  const rows = await readProducts(node.path, query, featuredSkus);
  const images = await loadImages(rows.map((row) => row.sku));
  const crumbs = crumbsFor(tree, slugPath);

  return {
    node,
    crumbs,
    children: node.children.map((child) => ({
      name: child.name,
      href: `/category/${child.slugPath}`,
      productCount: child.productCount,
    })),
    title: content.title || node.name,
    description: content.description,
    imageUrl: content.imageUrl,
    imageAlt: content.imageAlt || content.title || node.name,
    seo: {
      title: content.seoTitle || content.title || node.name,
      description: content.seoDescription || content.description || `Shop ${node.name} at Glen Appin.`,
      ogImageUrl: content.ogImageUrl || content.imageUrl,
    },
    products: rows.map((row) => toProduct(row, images.get(row.sku))),
    facets,
    total,
  };
});

export async function categoryRedirect(pathname: string): Promise<string | null> {
  const [redirects, slugs, categories] = await Promise.all([
    prisma.redirect.findMany(),
    prisma.slug.findMany({ select: { slug: true } }),
    prisma.product.findMany({
      where: { status: "ACTIVE", category: { not: null } },
      distinct: ["category"],
      select: { category: true },
    }),
  ]);
  const index = buildRedirectIndex(
    redirects,
    slugs.map((row) => row.slug),
    categories.flatMap((row) => (row.category ? [row.category] : [])),
  );
  return decideRedirect(pathname, index);
}

export function crumbsFor(tree: CategoryNode[], slugPath: string): { name: string; href: string }[] {
  const parts = slugPath.split("/").filter(Boolean);
  const crumbs: { name: string; href: string }[] = [];
  let level = tree;
  for (let index = 0; index < parts.length; index += 1) {
    const slug = parts.slice(0, index + 1).join("/");
    const node = level.find((item) => item.slugPath === slug);
    if (!node) break;
    crumbs.push({ name: node.name, href: `/category/${node.slugPath}` });
    level = node.children;
  }
  return crumbs;
}

async function readProducts(
  path: string,
  query: CategoryQuery,
  featuredSkus: string[],
): Promise<ProductRow[]> {
  const rows = await prisma.$queryRaw<ProductRow[]>`
    SELECT
      p.sku,
      p.name,
      p.category,
      sl.slug,
      pr.price,
      pr.currency,
      st.tracked,
      st.available
    FROM "Product" p
    INNER JOIN "Slug" sl ON sl.sku = p.sku
    LEFT JOIN "Price" pr ON pr.sku = p.sku
    LEFT JOIN "Stock" st ON st.sku = p.sku
    WHERE p.status = 'ACTIVE'
      AND p.category LIKE ${categoryLikePattern(path)} ESCAPE '\\'
      ${attributeSql(query)}
      ${stockSql(query)}
    ORDER BY ${orderSql(query.sort, featuredSkus)}
  `;
  return rows.filter((row) => matchesCategory(row.category, path) && row.slug);
}

async function readTotal(path: string): Promise<number> {
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    SELECT count(*)::int AS count
    FROM "Product" p
    INNER JOIN "Slug" sl ON sl.sku = p.sku
    WHERE p.status = 'ACTIVE'
      AND (
        p.category = ${path}
        OR p.category LIKE ${categoryDescendantLikePattern(path)} ESCAPE '\\'
      )
  `;
  return rows[0]?.count ?? 0;
}

async function readFacets(path: string): Promise<CategoryFacet[]> {
  const rows = await prisma.$queryRaw<FacetRow[]>`
    SELECT attr.key AS name, attr.value AS value, count(*)::int AS count
    FROM "Product" p
    INNER JOIN "Slug" sl ON sl.sku = p.sku
    CROSS JOIN LATERAL jsonb_each_text(
      CASE
        WHEN jsonb_typeof(COALESCE(p.attributes, 'null'::jsonb)) = 'object' THEN p.attributes
        ELSE '{}'::jsonb
      END
    ) AS attr(key, value)
    WHERE p.status = 'ACTIVE'
      AND attr.key <> 'variantGroup'
      AND btrim(attr.value) <> ''
      AND (
        p.category = ${path}
        OR p.category LIKE ${categoryDescendantLikePattern(path)} ESCAPE '\\'
      )
    GROUP BY attr.key, attr.value
    ORDER BY attr.key ASC, attr.value ASC
  `;
  const grouped = new Map<string, { value: string; count: number }[]>();
  for (const row of rows) {
    const values = grouped.get(row.name) ?? [];
    values.push({ value: row.value, count: Number(row.count) });
    grouped.set(row.name, values);
  }
  return [...grouped.entries()].map(([name, values]) => ({ name, values }));
}

function attributeSql(query: CategoryQuery): Prisma.Sql {
  const filters = Object.entries(query.attributes).map(([name, values]) => {
    if (name === "variantGroup" || values.length === 0) return Prisma.empty;
    return Prisma.sql`AND p.attributes->>${name} IN (${Prisma.join(values)})`;
  });
  if (filters.length === 0) return Prisma.empty;
  return Prisma.join(filters, " ");
}

function stockSql(query: CategoryQuery): Prisma.Sql {
  if (!query.inStock) return Prisma.empty;
  return Prisma.sql`
    AND (
      st.tracked IS NOT TRUE
      OR (st.available ~ ${DECIMAL} AND st.available::numeric > 0)
    )
  `;
}

function orderSql(sort: CategorySort, featuredSkus: string[]): Prisma.Sql {
  const featured =
    featuredSkus.length === 0
      ? Prisma.sql`ARRAY[]::text[]`
      : Prisma.sql`ARRAY[${Prisma.join(featuredSkus)}]::text[]`;
  if (sort === "price-asc") {
    return Prisma.sql`CASE WHEN pr.price ~ ${DECIMAL} THEN pr.price::numeric END ASC NULLS LAST, p.name ASC, p.sku ASC`;
  }
  if (sort === "price-desc") {
    return Prisma.sql`CASE WHEN pr.price ~ ${DECIMAL} THEN pr.price::numeric END DESC NULLS LAST, p.name ASC, p.sku ASC`;
  }
  if (sort === "newest") {
    return Prisma.sql`p."erpUpdatedAt" DESC NULLS LAST, p."syncedAt" DESC, p.name ASC, p.sku ASC`;
  }
  return Prisma.sql`(p.sku = ANY(${featured})) DESC, p.name ASC, p.sku ASC`;
}

type CmsFields = {
  title: string | null;
  description: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  ogImageUrl: string | null;
};

async function loadContent(path: string): Promise<CmsFields> {
  try {
    const content = await getCategoryContent(path);
    return {
      title: content?.title?.trim() || null,
      description: content?.description?.trim() || content?.seo?.description?.trim() || null,
      imageUrl: content?.heroImage?.url ?? null,
      imageAlt: content?.heroImage?.alt?.trim() || null,
      seoTitle: content?.seo?.title?.trim() || null,
      seoDescription: content?.seo?.description?.trim() || null,
      ogImageUrl: content?.seo?.ogImageUrl ?? null,
    };
  } catch (error) {
    console.info("Category CMS unavailable", error instanceof Error ? error.message : "failed");
    return {
      title: null,
      description: null,
      imageUrl: null,
      imageAlt: null,
      seoTitle: null,
      seoDescription: null,
      ogImageUrl: null,
    };
  }
}

async function loadFeaturedSkus(): Promise<string[]> {
  try {
    const skus = await cms.fetch<string[] | null>(featuredSkuQuery, {}, { cache: "no-store" });
    return (skus ?? []).filter((sku): sku is string => typeof sku === "string" && sku.length > 0);
  } catch (error) {
    console.info("Featured SKUs unavailable", error instanceof Error ? error.message : "failed");
    return [];
  }
}

type ImageFields = {
  title: string | null;
  url: string | null;
  alt: string | null;
  hoverUrl: string | null;
  hoverAlt: string | null;
};

async function loadImages(skus: string[]): Promise<Map<string, ImageFields>> {
  if (skus.length === 0) return new Map();
  try {
    const rows = await cms.fetch<
      {
        sku: string;
        title: string | null;
        images: { alt: string | null; url: string | null }[] | null;
      }[]
    >(
      defineQuery(`*[_type == "productContent" && sku in $skus]{
        sku,
        title,
        "images": images[0...2]{ alt, "url": asset->url }
      }`),
      { skus },
      { cache: "no-store" },
    );
    return new Map(
      rows.map((row) => {
        const [first, second] = row.images ?? [];
        return [
          row.sku,
          {
            title: row.title,
            url: first?.url ?? null,
            alt: first?.alt ?? null,
            hoverUrl: second?.url ?? null,
            hoverAlt: second?.alt ?? null,
          },
        ];
      }),
    );
  } catch (error) {
    console.info("Category product CMS unavailable", error instanceof Error ? error.message : "failed");
    return new Map();
  }
}

function toProduct(row: ProductRow, image: ImageFields | undefined): HomeProduct {
  const name = image?.title?.trim() || row.name;
  return {
    sku: row.sku,
    name,
    slug: row.slug,
    imageUrl: image?.url ?? null,
    imageAlt: image?.alt?.trim() || name,
    hoverImageUrl: image?.hoverUrl ?? null,
    hoverImageAlt: image?.hoverAlt?.trim() || name,
    price: row.price,
    currency: row.currency,
    tracked: row.tracked ?? false,
    available: row.available,
  };
}
