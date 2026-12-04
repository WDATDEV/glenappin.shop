import "server-only";

import type { Metadata } from "next";

import { getPage, listPageSlugs } from "@/lib/cms/queries";
import { withCanonical } from "@/lib/shop/metadata";
import { plainPortableText } from "@/lib/shop/portable-text";

export type ShopPage = {
  slug: string;
  title: string;
  description: string;
  body: unknown;
  seo: { title: string; description: string; ogImageUrl: string | null };
};

const reservedSlugs = new Set(["cart", "category", "checkout", "collections", "p", "search"]);

type FallbackPage = {
  title: string;
  description: string;
  body: unknown[];
};

function block(key: string, style: string, text: string) {
  return {
    _type: "block",
    _key: key,
    style,
    listItem: undefined,
    markDefs: [],
    children: [{ _type: "span", _key: `${key}-text`, text, marks: [] }],
  };
}

function item(key: string, listItem: "bullet" | "number", text: string) {
  return { ...block(key, "normal", text), listItem };
}

function linked(key: string, before: string, label: string, href: string, after: string) {
  return {
    _type: "block",
    _key: key,
    style: "normal",
    markDefs: [{ _key: `${key}-href`, _type: "link", href }],
    children: [
      { _type: "span", _key: `${key}-before`, text: before, marks: [] },
      { _type: "span", _key: `${key}-label`, text: label, marks: [`${key}-href`] },
      { _type: "span", _key: `${key}-after`, text: after, marks: [] },
    ],
  };
}

function legalBody(heading: string): unknown[] {
  return [
    block("heading", "h2", heading),
    block("intro", "normal", "We keep this page plain so you can read it quickly."),
    item("cover", "bullet", "What the page covers"),
    item("ask", "bullet", "How to ask a question"),
    block("short", "h3", "The short version"),
    item("read", "number", "Read the heading"),
    item("write", "number", "Write to the shop if you need the detail"),
    block("quote", "blockquote", "Ask us before you assume."),
    linked("links", "Write to ", "the shop", "/contact", ", or read the public guidance at "),
    linked("public", "", "gov.uk", "https://www.gov.uk/", "."),
  ];
}

const fallbacks: Record<string, FallbackPage> = {
  about: {
    title: "About",
    description: "Glen Appin of Scotland, and the cloth we sell.",
    body: [
      block("heading", "h2", "The shop"),
      block("copy", "normal", "Glen Appin of Scotland sells Harris Tweed bags, accessories, and gifts."),
    ],
  },
  shipping: {
    title: "Shipping",
    description: "How orders leave the shop.",
    body: [
      block("copy", "normal", "We dispatch from Scotland on working days. UK delivery is complimentary on orders over £75."),
    ],
  },
  returns: {
    title: "Returns",
    description: "How to send something back.",
    body: [block("copy", "normal", "Unworn items can be returned within 30 days.")],
  },
  contact: {
    title: "Contact",
    description: "Write to Glen Appin of Scotland.",
    body: [linked("email", "Email ", "hello@glenappin.shop", "mailto:hello@glenappin.shop", ".")],
  },
  privacy: {
    title: "Privacy",
    description: "What Glen Appin keeps, and why.",
    body: legalBody("What we keep"),
  },
  terms: {
    title: "Terms",
    description: "The terms of shopping with Glen Appin.",
    body: legalBody("Shopping with us"),
  },
  cookies: {
    title: "Cookies",
    description: "How this shop uses cookies.",
    body: legalBody("Cookies on this shop"),
  },
  journal: {
    title: "Journal",
    description: "Notes from Glen Appin.",
    body: [block("copy", "normal", "Stories from the mill and the shop will be published here.")],
  },
  collections: {
    title: "Collections",
    description: "Shop by category, or browse a curated edit.",
    body: [block("copy", "normal", "Shop by category, or browse a curated edit.")],
  },
  checkout: {
    title: "Checkout",
    description: "Checkout is being prepared.",
    body: [block("copy", "normal", "Checkout is being prepared.")],
  },
};

export const contentPageSlugs = Object.keys(fallbacks).filter((slug) => !reservedSlugs.has(slug));

export function shopPageMetadata(page: ShopPage, path?: string): Metadata {
  const metadata: Metadata = {
    title: page.seo.title,
    description: page.seo.description,
    openGraph: page.seo.ogImageUrl ? { images: [{ url: page.seo.ogImageUrl, alt: page.title }] } : undefined,
  };
  return path ? withCanonical(path, metadata) : metadata;
}

export async function getShopPage(slug: string): Promise<ShopPage | null> {
  const fallback = fallbacks[slug] ?? null;
  const cmsPage = await readPage(slug);
  const title = cmsPage?.title?.trim() || fallback?.title;
  if (!title) return null;
  const body = hasBody(cmsPage?.body) ? cmsPage?.body : (fallback?.body ?? []);
  const description =
    cmsPage?.seo?.description?.trim() ||
    plainPortableText(body) ||
    fallback?.description ||
    title;
  return {
    slug,
    title,
    description,
    body,
    seo: {
      title: cmsPage?.seo?.title?.trim() || title,
      description,
      ogImageUrl: cmsPage?.seo?.ogImageUrl ?? null,
    },
  };
}

export async function listContentSlugs(): Promise<string[]> {
  const published = await readSlugs();
  return [...new Set([...contentPageSlugs, ...published])]
    .map((slug) => slug.trim().toLowerCase())
    .filter((slug) => slug.length > 0 && !reservedSlugs.has(slug));
}

async function readPage(slug: string) {
  try {
    return await getPage(slug);
  } catch (error) {
    console.info("CMS page unavailable", error instanceof Error ? error.message : "failed");
    return null;
  }
}

async function readSlugs(): Promise<string[]> {
  try {
    return await listPageSlugs();
  } catch (error) {
    console.info("CMS page list unavailable", error instanceof Error ? error.message : "failed");
    return [];
  }
}

function hasBody(value: unknown): boolean {
  return Array.isArray(value) && value.length > 0;
}
