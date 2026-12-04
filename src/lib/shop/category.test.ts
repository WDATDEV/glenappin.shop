import { describe, expect, it } from "vitest";

import {
  CATEGORY_STATIC_CAP,
  categoryHref,
  categoryLikePattern,
  categoryStaticParams,
  findCategory,
  foldCategoryTree,
  matchesCategory,
  parseCategorySearch,
  toggleAttribute,
} from "./category-tree";
import { buildRedirectIndex, decideRedirect, unsuffixSlug } from "./redirects";

describe("category tree", () => {
  const tree = foldCategoryTree([
    { category: "Clothing / T-shirts", count: 2 },
    { category: "Clothing / Shirts", count: 1 },
    { category: "Gifts", count: 2 },
  ]);

  it("folds ERP paths and rolls product counts up to parents", () => {
    expect(tree.map((node) => [node.slugPath, node.productCount])).toEqual([
      ["clothing", 3],
      ["gifts", 2],
    ]);
    expect(findCategory(tree, "clothing/t-shirts")?.path).toBe("Clothing / T-shirts");
    expect(findCategory(tree, "clothing")?.children.map((child) => child.name)).toEqual([
      "Shirts",
      "T-shirts",
    ]);
  });

  it("keeps segment boundaries so a prefix cannot swallow the next category", () => {
    expect(matchesCategory("Clothing / T-shirts", "Clothing / T-shirts")).toBe(true);
    expect(matchesCategory("Clothing / T-shirts / Wool", "Clothing / T-shirts")).toBe(true);
    expect(matchesCategory("Clothing / Shirts", "Clothing / T-shirts")).toBe(false);
    expect(matchesCategory("Clothing / Shirts", "Clothing / Shirt")).toBe(false);
    expect(matchesCategory("Clothing / T-shirtsExtra", "Clothing / T-shirts")).toBe(false);
    expect(categoryLikePattern("Clothing / T-shirts")).toBe("Clothing / T-shirts%");
  });

  it("returns no static params once the tree is past the cap", () => {
    const under = Array.from({ length: CATEGORY_STATIC_CAP }, (_, index) => `cat-${index}`);
    const over = [...under, "cat-extra"];
    expect(categoryStaticParams(under)).toHaveLength(CATEGORY_STATIC_CAP);
    expect(categoryStaticParams(over)).toEqual([]);
  });

  it("reads attribute filters from the query string", () => {
    const query = parseCategorySearch({
      sort: "price-asc",
      inStock: "1",
      "attr.Size": "M",
      "attr.Colour": ["Red", "Navy"],
    });
    expect(query).toEqual({
      sort: "price-asc",
      inStock: true,
      attributes: { Size: ["M"], Colour: ["Red", "Navy"] },
    });
    expect(categoryHref("clothing/t-shirts", toggleAttribute(query, "Size", "M"))).toBe(
      "/category/clothing/t-shirts?sort=price-asc&inStock=1&attr.Colour=Navy&attr.Colour=Red",
    );
  });
});

describe("redirects", () => {
  const index = buildRedirectIndex(
    [
      { from: "old-tee", to: "t-shirt-red-m" },
      { from: "/category/tees", to: "/category/clothing/t-shirts" },
      { from: "evil", to: "https://example.com" },
    ],
    ["t-shirt-red-m"],
    ["Clothing / T-shirts", "Gifts"],
  );

  it("canonicalises a numeric slug suffix when the plain slug exists", () => {
    expect(unsuffixSlug("t-shirt-red-m-2")).toBe("t-shirt-red-m");
    expect(unsuffixSlug("t-shirt-red-m-1")).toBeNull();
    expect(decideRedirect("/products/t-shirt-red-m-2", index)).toBe("/p/t-shirt-red-m");
    expect(decideRedirect("/p/t-shirt-red-m-2", index)).toBe("/p/t-shirt-red-m");
    expect(decideRedirect("/products/missing-2", index)).toBeNull();
    expect(
      decideRedirect("/products/t-shirt-red-m-2", {
        ...index,
        slugs: new Set([...index.slugs, "t-shirt-red-m-2"]),
      }),
    ).toBe("/p/t-shirt-red-m-2");
    expect(
      decideRedirect("/p/t-shirt-red-m-2", {
        ...index,
        slugs: new Set([...index.slugs, "t-shirt-red-m-2"]),
      }),
    ).toBeNull();
    expect(decideRedirect("/category/clothing/t-shirts-2", index)).toBe(
      "/category/clothing/t-shirts",
    );
  });

  it("301s unknown paths that are stored redirects and ignores external targets", () => {
    expect(decideRedirect("/products/old-tee", index)).toBe("/p/t-shirt-red-m");
    expect(decideRedirect("/old-tee", index)).toBe("/p/t-shirt-red-m");
    expect(decideRedirect("/category/tees", index)).toBe("/category/clothing/t-shirts");
    expect(decideRedirect("/products/evil", index)).toBeNull();
  });
});
