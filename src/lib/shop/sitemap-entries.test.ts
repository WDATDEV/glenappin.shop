import { describe, expect, it } from "vitest";

import type { CategoryNode } from "@/lib/shop/category-tree";
import { buildSitemapEntries } from "@/lib/shop/sitemap-entries";

const clothing: CategoryNode = {
  name: "Clothing",
  path: "Clothing",
  slugPath: "clothing",
  productCount: 2,
  children: [
    {
      name: "T-shirts",
      path: "Clothing / T-shirts",
      slugPath: "clothing/t-shirts",
      productCount: 1,
      children: [],
    },
  ],
};

describe("sitemap entries", () => {
  it("lists live paths and keeps the newer of syncedAt and CMS updatedAt", () => {
    const entries = buildSitemapEntries({
      products: [
        { sku: "CAP", slug: "harris-tweed-cap", category: "Accessories", syncedAt: new Date("2026-03-01") },
        { sku: "TEE", slug: "t-shirt-red-m", category: "Clothing / T-shirts", syncedAt: new Date("2026-04-02") },
      ],
      categories: [clothing],
      pages: [
        { slug: "home", updatedAt: new Date("2026-05-01") },
        { slug: "about", updatedAt: new Date("2026-02-01") },
      ],
      collections: [{ slug: "harris-tweed", updatedAt: null, skus: ["CAP"] }],
      pageSlugs: ["about", "shipping"],
      collectionSlug: "harris-tweed",
    });
    const byPath = new Map(entries.map((entry) => [entry.path, entry.lastModified?.toISOString()]));
    expect(byPath.get("/")).toBe(new Date("2026-05-01").toISOString());
    expect(byPath.get("/category/clothing")).toBe(new Date("2026-04-02").toISOString());
    expect(byPath.get("/category/clothing/t-shirts")).toBe(new Date("2026-04-02").toISOString());
    expect(byPath.get("/p/harris-tweed-cap")).toBe(new Date("2026-03-01").toISOString());
    expect(byPath.get("/about")).toBe(new Date("2026-02-01").toISOString());
    expect(byPath.has("/shipping")).toBe(true);
    expect(byPath.get("/collections/harris-tweed")).toBe(new Date("2026-03-01").toISOString());
    expect(byPath.has("/cart")).toBe(false);
    expect(byPath.has("/home")).toBe(false);
  });
});
