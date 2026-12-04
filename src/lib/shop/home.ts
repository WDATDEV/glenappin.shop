import "server-only";

import { unstable_cache } from "next/cache";
import { defineQuery } from "next-sanity";

import { cms } from "@/lib/cms/client";
import { prisma } from "@/lib/db";
import {
  assembleHome,
  type CatalogRow,
  type HomeCms,
  type HomePageData,
} from "@/lib/shop/assemble";

const homeQuery = defineQuery(`{
  "page": *[_type == "page" && slug == "home"][0]{
    title,
    subhead,
    "heroImage": heroImage{ alt, "url": asset->url },
    editorial,
    "editorialImage": editorialImage{ alt, "url": asset->url },
    body,
    seo{ title, description, "ogImageUrl": ogImage.asset->url }
  },
  "featured": *[_type == "productContent" && featured == true] | order(sku asc) [0...8]{
    sku,
    title,
    "image": images[0]{ alt, "url": asset->url },
    "hoverImage": images[1]{ alt, "url": asset->url }
  },
  "settings": *[_id == "siteSettings"][0]{ trustItems },
  "categories": *[_type == "categoryContent"]{
    path,
    title,
    "image": heroImage{ alt, "url": asset->url }
  }
}`);

async function loadHomePage(): Promise<HomePageData> {
  const [rows, content, paths] = await Promise.all([
    loadCatalog(),
    loadCms(),
    loadCategoryPaths(),
  ]);
  return assembleHome({ rows, cms: content, paths });
}

export const getHomePage = unstable_cache(loadHomePage, ["home-page"], {
  revalidate: 300,
  tags: ["home", "stock"],
});

async function loadCatalog(): Promise<CatalogRow[]> {
  try {
    const rows = await prisma.product.findMany({
      where: { status: "ACTIVE" },
      select: {
        sku: true,
        name: true,
        slug: { select: { slug: true } },
        price: { select: { price: true, currency: true } },
        stock: { select: { tracked: true, available: true } },
      },
    });
    return rows.map((row) => ({
      sku: row.sku,
      name: row.name,
      slug: row.slug?.slug ?? null,
      price: row.price?.price ?? null,
      currency: row.price?.currency ?? null,
      tracked: row.stock?.tracked ?? false,
      available: row.stock?.available ?? null,
    }));
  } catch (error) {
    console.info("Home catalog unavailable", error instanceof Error ? error.message : "failed");
    return [];
  }
}

async function loadCms(): Promise<HomeCms | null> {
  try {
    return await cms.fetch<HomeCms>(homeQuery, {}, { cache: "no-store" });
  } catch (error) {
    console.info("Home CMS unavailable", error instanceof Error ? error.message : "failed");
    return null;
  }
}

async function loadCategoryPaths(): Promise<string[]> {
  try {
    const rows = await prisma.product.findMany({
      where: { status: "ACTIVE", category: { not: null } },
      distinct: ["category"],
      select: { category: true },
    });
    return rows.flatMap((row) => (row.category ? [row.category] : []));
  } catch (error) {
    console.info("Home categories unavailable", error instanceof Error ? error.message : "failed");
    return [];
  }
}
