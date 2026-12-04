import { slugify } from "@/lib/sync/slug";

export const FEATURED_LIMIT = 8;
export const CATEGORY_TILE_LIMIT = 4;
export const HARRIS_TWEED_HREF = "/collections/harris-tweed";

export const defaultTrust = [
  "Authentic Harris Tweed",
  "Free UK delivery over £75",
  "30-day returns",
  "UK support",
] as const;

export type CmsImage = {
  alt: string | null;
  url: string | null;
};

export type CatalogRow = {
  sku: string;
  name: string;
  slug: string | null;
  price: string | null;
  currency: string | null;
  tracked: boolean;
  available: string | null;
};

export type HomeCms = {
  page: {
    title: string | null;
    subhead: string | null;
    heroImage: CmsImage | null;
    editorial: string | null;
    editorialImage: CmsImage | null;
    body: unknown;
    seo: {
      title: string | null;
      description: string | null;
      ogImageUrl: string | null;
    } | null;
  } | null;
  featured: {
    sku: string | null;
    title: string | null;
    image: CmsImage | null;
    hoverImage?: CmsImage | null;
  }[] | null;
  settings: { trustItems: (string | null)[] | null } | null;
  categories: {
    path: string | null;
    title: string | null;
    image: CmsImage | null;
  }[] | null;
};

export type HomeProduct = {
  sku: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  imageAlt: string;
  hoverImageUrl: string | null;
  hoverImageAlt: string;
  price: string | null;
  currency: string | null;
  tracked: boolean;
  available: string | null;
};

export type HomeCategoryTile = {
  title: string;
  href: string;
  imageUrl: string | null;
  imageAlt: string;
};

export type HomePageData = {
  hero: {
    headline: string;
    subhead: string;
    imageUrl: string | null;
    imageAlt: string;
    ctaHref: string;
    ctaLabel: string;
  };
  featured: HomeProduct[];
  categories: HomeCategoryTile[];
  trust: string[];
  editorial: {
    heading: string;
    paragraph: string;
    imageUrl: string | null;
    imageAlt: string;
  };
  seo: {
    title: string;
    description: string;
    ogImageUrl: string | null;
  };
};

const fallbackHero = {
  headline: "Beautiful Harris Tweed, from the new shop.",
  subhead: "Bags, caps, and accessories woven in the Outer Hebrides.",
};

const fallbackEditorial =
  "Each piece is cut from cloth stamped with the Harris Tweed Orb and finished in the islands.";

export function assembleHome(input: {
  rows: CatalogRow[];
  cms: HomeCms | null;
  paths: string[];
}): HomePageData {
  const page = input.cms?.page ?? null;
  const headline = text(page?.title) || fallbackHero.headline;
  const subhead = text(page?.subhead) || fallbackHero.subhead;
  const editorialParagraph = text(page?.editorial) || plainText(page?.body) || fallbackEditorial;
  const heroImage = imageOrNull(page?.heroImage);
  const editorialImage = imageOrNull(page?.editorialImage);

  return {
    hero: {
      headline,
      subhead,
      imageUrl: heroImage?.url ?? null,
      imageAlt: heroImage?.alt || headline,
      ctaHref: HARRIS_TWEED_HREF,
      ctaLabel: "Shop Harris Tweed",
    },
    featured: joinFeatured(input.cms?.featured ?? [], input.rows),
    categories: categoryTiles(input.paths, input.cms?.categories ?? []),
    trust: trustLabels(input.cms?.settings?.trustItems ?? []),
    editorial: {
      heading: "From the islands",
      paragraph: editorialParagraph,
      imageUrl: editorialImage?.url ?? null,
      imageAlt: editorialImage?.alt || "Harris Tweed cloth",
    },
    seo: {
      title: text(page?.seo?.title) || headline,
      description: text(page?.seo?.description) || subhead,
      ogImageUrl: text(page?.seo?.ogImageUrl) || heroImage?.url || null,
    },
  };
}

export function joinFeatured(
  featured: HomeCms["featured"],
  rows: CatalogRow[],
): HomeProduct[] {
  const bySku = new Map(rows.map((row) => [row.sku, row]));
  const products: HomeProduct[] = [];

  for (const item of featured ?? []) {
    if (products.length >= FEATURED_LIMIT) break;
    const sku = text(item.sku);
    if (!sku) continue;
    const row = bySku.get(sku);
    const slug = text(row?.slug);
    if (!row || !slug) continue;
    const name = text(item.title) || row.name;
    const image = imageOrNull(item.image);
    const hover = imageOrNull(item.hoverImage);
    products.push({
      sku,
      name,
      slug,
      imageUrl: image?.url ?? null,
      imageAlt: image?.alt || name,
      hoverImageUrl: hover?.url ?? null,
      hoverImageAlt: hover?.alt || name,
      price: text(row.price) || null,
      currency: text(row.currency) || null,
      tracked: row.tracked,
      available: row.available,
    });
  }

  return products;
}

export function categoryTiles(
  paths: string[],
  content: NonNullable<HomeCms["categories"]>,
): HomeCategoryTile[] {
  const tops = new Set<string>();
  for (const path of paths) {
    const top = path
      .split("/")
      .map((part) => part.trim())
      .find(Boolean);
    if (top) tops.add(top);
  }

  return [...tops]
    .sort((left, right) => left.localeCompare(right))
    .slice(0, CATEGORY_TILE_LIMIT)
    .map((title) => {
      const match = content.find((item) => {
        const path = text(item.path);
        return path === title || path.startsWith(`${title} /`);
      });
      const image = imageOrNull(match?.image);
      const slug = slugify(title);
      return {
        title,
        href: `/category/${slug || "shop"}`,
        imageUrl: image?.url ?? null,
        imageAlt: image?.alt || title,
      };
    });
}

function trustLabels(items: (string | null)[] | null): string[] {
  const provided = (items ?? []).map((item) => text(item)).filter(Boolean);
  return defaultTrust.map((label, index) => provided[index] || label);
}

function imageOrNull(image: CmsImage | null | undefined): { url: string; alt: string } | null {
  const url = text(image?.url);
  if (!url) return null;
  return { url, alt: text(image?.alt) };
}

function text(value: string | null | undefined): string {
  return value?.trim() ?? "";
}

function plainText(value: unknown): string {
  if (!Array.isArray(value)) return "";
  const parts: string[] = [];
  for (const block of value) {
    if (!block || typeof block !== "object" || !("children" in block)) continue;
    const children = (block as { children?: unknown }).children;
    if (!Array.isArray(children)) continue;
    for (const child of children) {
      if (child && typeof child === "object" && "text" in child) {
        const piece = (child as { text?: unknown }).text;
        if (typeof piece === "string" && piece.trim()) parts.push(piece.trim());
      }
    }
  }
  return parts.join(" ");
}
