import { fmt, parse } from "@/lib/db/money";
import { slugify } from "@/lib/sync/slug";

export type StockBadge = "In stock" | "Low stock" | "Sold out";

export type PricedProduct = {
  price: string | null;
  currency: string | null;
  tracked: boolean;
  available: string | null;
};

export type VariantProduct = PricedProduct & {
  sku: string;
  slug: string;
  attributes: Record<string, string>;
};

export type VariantChoice = {
  value: string;
  href: string;
  current: boolean;
  soldOut: boolean;
};

export type VariantAxis = {
  name: string;
  values: VariantChoice[];
};

const axisRank: Record<string, number> = {
  Size: 0,
  Colour: 1,
  Color: 1,
};

export const defaultProductNotes = {
  delivery: "Complimentary UK delivery on orders over £75. We dispatch from Scotland on working days.",
  returns: "Unworn items can be returned within 30 days.",
  materials: "Harris Tweed cloth is woven in the Outer Hebrides and stamped with the Orb.",
} as const;

/** Canonical path for a product. The public segment is the CRM SKU. */
export function productUrl(product: { sku: string }): string {
  return `/product/${encodeURIComponent(product.sku)}`;
}

export function priceLabel(price: string | null, currency: string | null): string {
  if (!price?.trim() || !currency?.trim()) return "Contact us";
  try {
    return fmt(price, currency);
  } catch {
    return "Contact us";
  }
}

export function stockBadge(product: {
  tracked: boolean;
  available: string | null;
}): StockBadge | null {
  if (!product.tracked || product.available == null) return null;
  let quantity;
  try {
    quantity = parse(product.available);
  } catch {
    return null;
  }
  if (quantity.lte(0)) return "Sold out";
  if (quantity.lte(5)) return "Low stock";
  return "In stock";
}

export function cartAction(product: PricedProduct): { label: string; disabled: boolean } {
  if (stockBadge(product) === "Sold out") return { label: "Sold out", disabled: true };
  if (!product.price?.trim() || !product.currency?.trim()) return { label: "Coming soon", disabled: true };
  try {
    fmt(product.price, product.currency);
  } catch {
    return { label: "Coming soon", disabled: true };
  }
  return { label: "Add to cart", disabled: false };
}

export function variantAxes(current: VariantProduct, siblings: VariantProduct[]): VariantAxis[] {
  const all = [current, ...siblings.filter((item) => item.sku !== current.sku)];
  if (all.length < 2) return [];

  const names = new Set<string>();
  for (const item of all) {
    for (const [key, value] of Object.entries(item.attributes)) {
      if (value.trim()) names.add(key);
    }
  }

  const ordered = [...names].sort(
    (left, right) => (axisRank[left] ?? 10) - (axisRank[right] ?? 10) || left.localeCompare(right),
  );

  return ordered
    .map((name) => ({ name, values: choicesFor(name, ordered, current, all) }))
    .filter((axis) => axis.values.length > 1);
}

export function categoryCrumbs(category: string | null): { name: string; href: string }[] {
  if (!category) return [];
  const crumbs: { name: string; href: string }[] = [];
  const names: string[] = [];
  for (const part of category.split("/")) {
    const name = part.trim();
    if (!name || !slugify(name)) continue;
    names.push(name);
    crumbs.push({
      name,
      href: `/category/${names.map((item) => slugify(item)).join("/")}`,
    });
  }
  return crumbs;
}

export function plainText(value: unknown): string {
  if (!Array.isArray(value)) return "";
  const parts: string[] = [];
  for (const block of value) {
    if (!block || typeof block !== "object" || !("children" in block)) continue;
    const children = (block as { children?: unknown }).children;
    if (!Array.isArray(children)) continue;
    for (const child of children) {
      if (child && typeof child === "object" && "text" in child) {
        const text = (child as { text?: unknown }).text;
        if (typeof text === "string" && text.trim()) parts.push(text.trim());
      }
    }
  }
  return parts.join(" ");
}

export function productJsonLd(product: {
  name: string;
  sku: string;
  slug: string;
  description: string;
  images: string[];
  price: string | null;
  currency: string | null;
  tracked: boolean;
  available: string | null;
  origin: string;
}): Record<string, unknown> {
  const url = absoluteUrl(product.origin, productUrl(product));
  const data: Record<string, unknown> = {
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.description,
    url,
  };
  if (product.images.length > 0) data.image = product.images;
  if (product.price?.trim() && product.currency?.trim()) {
    try {
      fmt(product.price, product.currency);
      data.offers = {
        "@type": "Offer",
        price: product.price,
        priceCurrency: product.currency,
        availability:
          stockBadge(product) === "Sold out"
            ? "https://schema.org/OutOfStock"
            : "https://schema.org/InStock",
        url,
      };
    } catch {
      // A price that cannot be formatted is omitted rather than sent as zero.
    }
  }
  return data;
}

export function absoluteUrl(origin: string, path: string): string {
  const base = origin.replace(/\/$/, "");
  if (path === "/") return `${base}/`;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

function choicesFor(
  axis: string,
  axes: string[],
  current: VariantProduct,
  all: VariantProduct[],
): VariantChoice[] {
  const values: string[] = [];
  for (const item of all) {
    const value = item.attributes[axis]?.trim();
    if (value && !values.includes(value)) values.push(value);
  }
  values.sort((left, right) => left.localeCompare(right));

  return values.flatMap((value) => {
    const match = findVariant(axis, value, axes, current, all);
    if (!match) return [];
    return [
      {
        value,
        href: productUrl(match),
        current: match.sku === current.sku,
        soldOut: stockBadge(match) === "Sold out",
      },
    ];
  });
}

function findVariant(
  axis: string,
  value: string,
  axes: string[],
  current: VariantProduct,
  all: VariantProduct[],
): VariantProduct | null {
  const desired = { ...current.attributes, [axis]: value };
  const exact = all.find((item) => axes.every((name) => (item.attributes[name] ?? "") === (desired[name] ?? "")));
  if (exact) return exact;
  return all.find((item) => item.attributes[axis] === value) ?? null;
}
