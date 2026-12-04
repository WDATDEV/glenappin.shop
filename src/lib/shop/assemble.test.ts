import { describe, expect, it } from "vitest";

import { assembleHome, type CatalogRow, type HomeCms } from "./assemble";

const tee: CatalogRow = {
  sku: "TEE-RED-M",
  name: "T-shirt",
  slug: "t-shirt-red-m",
  price: "24.00",
  currency: "GBP",
  tracked: true,
  available: "12",
};

describe("assembleHome", () => {
  it("renders fallbacks and an empty featured list when nothing is seeded", () => {
    const home = assembleHome({ rows: [], cms: null, paths: [] });

    expect(home.featured).toEqual([]);
    expect(home.categories).toEqual([]);
    expect(home.hero.ctaHref).toBe("/collections/harris-tweed");
    expect(home.hero.imageUrl).toBeNull();
    expect(home.trust).toHaveLength(4);
    expect(home.editorial.paragraph.length).toBeGreaterThan(0);
  });

  it("joins featured CMS products with Postgres and skips SKUs that are not in the catalog", () => {
    const cms: HomeCms = {
      page: null,
      settings: { trustItems: ["Orb marked", null, null, null] },
      categories: [
        {
          path: "Clothing / T-shirts",
          title: "T-shirts",
          image: { url: "https://cdn.sanity.io/images/tee.jpg", alt: "A red tee" },
        },
      ],
      featured: [
        {
          sku: "MISSING",
          title: "Gone",
          image: null,
        },
        {
          sku: "TEE-RED-M",
          title: "Red tee",
          image: { url: "https://cdn.sanity.io/images/red.jpg", alt: "Red T-shirt" },
        },
        {
          sku: "NO-SLUG",
          title: "Unlinked",
          image: null,
        },
      ],
    };

    const home = assembleHome({
      rows: [tee, { ...tee, sku: "NO-SLUG", slug: null }],
      cms,
      paths: ["Clothing / T-shirts", "Gifts", "A", "B", "C"],
    });

    expect(home.featured.map((product) => product.sku)).toEqual(["TEE-RED-M"]);
    expect(home.featured[0]).toMatchObject({
      name: "Red tee",
      slug: "t-shirt-red-m",
      price: "24.00",
      currency: "GBP",
      imageAlt: "Red T-shirt",
    });
    expect(home.categories.map((tile) => tile.href)).toEqual([
      "/category/a",
      "/category/b",
      "/category/c",
      "/category/clothing",
    ]);
    expect(home.categories.find((tile) => tile.title === "Clothing")).toMatchObject({
      imageAlt: "A red tee",
    });
    expect(home.trust[0]).toBe("Orb marked");
    expect(home.trust[1]).toBe("Free UK delivery over £75");
  });
});
