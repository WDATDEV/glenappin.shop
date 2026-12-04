import "server-only";

import { defineQuery } from "next-sanity";

import { cms } from "@/lib/cms/client";
import { getCollection, listCollections, type CollectionContent } from "@/lib/cms/queries";
import { prisma } from "@/lib/db";
import { HARRIS_TWEED_HREF, type HomeProduct } from "@/lib/shop/assemble";
import { getCategoryTree } from "@/lib/shop/category";

const FALLBACK_SLUG = HARRIS_TWEED_HREF.slice("/collections/".length);

const imageQuery = defineQuery(`*[_type == "productContent" && sku in $skus]{
  sku,
  title,
  images[0...2]{ alt, "url": asset->url }
}`);

export type CollectionSummary = {
  slug: string;
  title: string;
  description: string | null;
  href: string;
};

export type CollectionsIndex = {
  categories: { title: string; href: string; productCount: number }[];
  collections: CollectionSummary[];
};

export type CollectionPageData = {
  title: string;
  description: string | null;
  seo: { title: string; description: string; ogImageUrl: string | null };
  products: HomeProduct[];
  emptyLabel: string;
};

const emptyLabel = "Nothing in this collection yet.";

export async function getCollectionsIndex(): Promise<CollectionsIndex> {
  const [tree, curated] = await Promise.all([readCategories(), readCollectionList()]);
  const collections = curated.map(toSummary);
  if (!collections.some((item) => item.slug === FALLBACK_SLUG)) {
    collections.push({
      slug: FALLBACK_SLUG,
      title: "Harris Tweed",
      description: "Cloth woven in the Outer Hebrides.",
      href: HARRIS_TWEED_HREF,
    });
  }
  collections.sort((left, right) => left.title.localeCompare(right.title));
  return {
    categories: tree.map((node) => ({
      title: node.name,
      href: `/category/${node.slugPath}`,
      productCount: node.productCount,
    })),
    collections,
  };
}

export async function getCollectionPage(slug: string): Promise<CollectionPageData | null> {
  const content = await readCollection(slug);
  const fallback = slug === FALLBACK_SLUG;
  if (!content && !fallback) return null;
  const title = content?.title?.trim() || "Harris Tweed";
  const description = content?.description?.trim() || (fallback ? "Cloth woven in the Outer Hebrides." : null);
  const skus = content ? cleanSkus(content.skus) : await tweedSkus();
  const products = await loadProducts(skus);
  return {
    title,
    description,
    seo: {
      title: content?.seo?.title?.trim() || title,
      description: content?.seo?.description?.trim() || description || title,
      ogImageUrl: content?.seo?.ogImageUrl ?? null,
    },
    products,
    emptyLabel,
  };
}

export async function listCollectionSlugs(): Promise<string[]> {
  const curated = await readCollectionList();
  return [...new Set([FALLBACK_SLUG, ...curated.map((item) => item.slug)])];
}

function toSummary(content: CollectionContent): CollectionSummary {
  return {
    slug: content.slug,
    title: content.title,
    description: content.description?.trim() || null,
    href: `/collections/${content.slug}`,
  };
}

async function readCategories() {
  try {
    return await getCategoryTree();
  } catch (error) {
    console.info("Collection categories unavailable", error instanceof Error ? error.message : "failed");
    return [];
  }
}

async function readCollectionList(): Promise<CollectionContent[]> {
  try {
    const rows = await listCollections();
    return rows.filter((row) => row.slug?.trim() && row.title?.trim());
  } catch (error) {
    console.info("CMS collections unavailable", error instanceof Error ? error.message : "failed");
    return [];
  }
}

async function readCollection(slug: string): Promise<CollectionContent | null> {
  try {
    return await getCollection(slug);
  } catch (error) {
    console.info("CMS collection unavailable", error instanceof Error ? error.message : "failed");
    return null;
  }
}

async function tweedSkus(): Promise<string[]> {
  try {
    const rows = await prisma.product.findMany({
      where: {
        status: "ACTIVE",
        OR: [
          { name: { contains: "tweed", mode: "insensitive" } },
          { description: { contains: "tweed", mode: "insensitive" } },
          { category: { contains: "tweed", mode: "insensitive" } },
        ],
      },
      select: { sku: true },
      orderBy: { name: "asc" },
    });
    return rows.map((row) => row.sku);
  } catch (error) {
    console.info("Harris Tweed products unavailable", error instanceof Error ? error.message : "failed");
    return [];
  }
}

async function loadProducts(skus: string[]): Promise<HomeProduct[]> {
  if (skus.length === 0) return [];
  try {
    const [rows, images] = await Promise.all([
      prisma.product.findMany({
        where: { sku: { in: skus }, status: "ACTIVE" },
        include: { price: true, stock: true, slug: true },
      }),
      loadImages(skus),
    ]);
    const bySku = new Map(rows.map((row) => [row.sku, row]));
    return skus.flatMap((sku) => {
      const row = bySku.get(sku);
      const slug = row?.slug?.slug;
      if (!row || !slug) return [];
      const image = images.get(sku);
      const name = image?.title?.trim() || row.name;
      return [
        {
          sku,
          name,
          slug,
          imageUrl: image?.imageUrl ?? null,
          imageAlt: image?.imageAlt || name,
          hoverImageUrl: image?.hoverImageUrl ?? null,
          hoverImageAlt: image?.hoverImageAlt || "",
          price: row.price?.price ?? null,
          currency: row.price?.currency ?? null,
          tracked: row.stock?.tracked ?? false,
          available: row.stock?.available ?? null,
        },
      ];
    });
  } catch (error) {
    console.info("Collection products unavailable", error instanceof Error ? error.message : "failed");
    return [];
  }
}

async function loadImages(skus: string[]) {
  try {
    const rows = await cms.fetch<
      {
        sku: string;
        title: string | null;
        images: { alt: string | null; url: string | null }[] | null;
      }[]
    >(imageQuery, { skus }, { cache: "no-store" });
    return new Map(
      rows.map((row) => {
        const [image, hover] = row.images ?? [];
        return [
          row.sku,
          {
            title: row.title,
            imageUrl: httpsUrl(image?.url),
            imageAlt: image?.alt?.trim() || "",
            hoverImageUrl: httpsUrl(hover?.url),
            hoverImageAlt: hover?.alt?.trim() || "",
          },
        ] as const;
      }),
    );
  } catch (error) {
    console.info("Collection CMS unavailable", error instanceof Error ? error.message : "failed");
    return new Map<
      string,
      {
        title: string | null;
        imageUrl: string | null;
        imageAlt: string;
        hoverImageUrl: string | null;
        hoverImageAlt: string;
      }
    >();
  }
}

function cleanSkus(skus: string[] | null): string[] {
  return [...new Set((skus ?? []).map((sku) => sku.trim()).filter(Boolean))];
}

function httpsUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}
