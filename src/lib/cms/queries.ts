import "server-only";

import { defineQuery } from "next-sanity";

import { cms } from "@/lib/cms/client";

export type CmsImage = {
  alt: string | null;
  hotspot: { x: number; y: number; height: number; width: number } | null;
  crop: { top: number; bottom: number; left: number; right: number } | null;
  url: string | null;
};

export type CmsSeo = {
  title: string | null;
  description: string | null;
  ogImageUrl: string | null;
};

export type PortableText = unknown[];

export type ProductContent = {
  sku: string;
  slug: string;
  title: string | null;
  shortDescription: string | null;
  longDescription: PortableText | null;
  images: CmsImage[] | null;
  variantGroup: string | null;
  seo: CmsSeo | null;
  featured: boolean | null;
  relatedSkus: string[] | null;
};

export type CategoryContent = {
  path: string;
  title: string;
  description: string | null;
  heroImage: CmsImage | null;
  seo: CmsSeo | null;
};

export type PageContent = {
  slug: string;
  title: string;
  body: PortableText | null;
  seo: CmsSeo | null;
};

export type CollectionContent = {
  slug: string;
  title: string;
  description: string | null;
  skus: string[] | null;
  seo: CmsSeo | null;
};

export type SiteSettings = {
  announcement: string | null;
  footerColumns: { title: string; links: { label: string; href: string }[] | null }[] | null;
  socialLinks: { label: string; url: string }[] | null;
  contactEmail: string | null;
  vatNumber: string | null;
  deliveryNote: string | null;
  returnsNote: string | null;
  materialsNote: string | null;
};

const imageProjection = `{
  alt,
  hotspot,
  crop,
  "url": asset->url
}`;

const seoProjection = `{
  title,
  description,
  "ogImageUrl": ogImage.asset->url
}`;

export const productContentQuery = defineQuery(`
  *[_type == "productContent" && sku in $skus]{
    sku,
    slug,
    title,
    shortDescription,
    longDescription,
    images[]${imageProjection},
    variantGroup,
    seo${seoProjection},
    featured,
    relatedSkus
  }
`);

export const categoryContentQuery = defineQuery(`
  *[_type == "categoryContent" && path == $path][0]{
    path,
    title,
    description,
    "heroImage": heroImage${imageProjection},
    seo${seoProjection}
  }
`);

const bodyProjection = `{
  ...,
  _type == "image" => {
    alt,
    "url": asset->url
  }
}`;

export const pageQuery = defineQuery(`
  *[_type == "page" && slug == $slug][0]{
    slug,
    title,
    body[]${bodyProjection},
    seo${seoProjection}
  }
`);

export const pageSlugsQuery = defineQuery(`*[_type == "page" && defined(slug)].slug`);

export const collectionQuery = defineQuery(`
  *[_type == "collection" && slug == $slug][0]{
    slug,
    title,
    description,
    skus,
    seo${seoProjection}
  }
`);

export const collectionsQuery = defineQuery(`
  *[_type == "collection" && defined(slug)] | order(title asc) {
    slug,
    title,
    description,
    skus,
    seo${seoProjection}
  }
`);

export const siteSettingsQuery = defineQuery(`
  *[_id == "siteSettings"][0]{
    announcement,
    footerColumns[]{ title, links[]{ label, href } },
    socialLinks[]{ label, url },
    contactEmail,
    vatNumber,
    deliveryNote,
    returnsNote,
    materialsNote
  }
`);

export async function getProductContent(skus: string[]): Promise<ProductContent[]> {
  if (skus.length === 0) return [];
  return cms.fetch<ProductContent[]>(
    productContentQuery,
    { skus },
    { next: { tags: ["cms:product"] } },
  );
}

export async function getCategoryContent(path: string): Promise<CategoryContent | null> {
  return cms.fetch<CategoryContent | null>(
    categoryContentQuery,
    { path },
    { next: { tags: ["cms:category"] } },
  );
}

export async function getPage(slug: string): Promise<PageContent | null> {
  return cms.fetch<PageContent | null>(
    pageQuery,
    { slug },
    { next: { tags: ["cms:page"] } },
  );
}

export async function listPageSlugs(): Promise<string[]> {
  const slugs = await cms.fetch<unknown[]>(pageSlugsQuery, {}, { next: { tags: ["cms:page"] } });
  return slugs.filter((slug): slug is string => typeof slug === "string" && slug.trim().length > 0);
}

export async function listCollections(): Promise<CollectionContent[]> {
  return cms.fetch<CollectionContent[]>(collectionsQuery, {}, { next: { tags: ["cms:collection"] } });
}

export async function getCollection(slug: string): Promise<CollectionContent | null> {
  return cms.fetch<CollectionContent | null>(
    collectionQuery,
    { slug },
    { next: { tags: ["cms:collection"] } },
  );
}

export async function getSiteSettings(): Promise<SiteSettings | null> {
  return cms.fetch<SiteSettings | null>(siteSettingsQuery, {}, {
    next: { tags: ["cms:settings"] },
  });
}
