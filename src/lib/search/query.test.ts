import { describe, expect, it } from "vitest";

import { inStock, searchDocument } from "@/lib/search/documents";
import {
  parseSearchQuery,
  productIndexSettings,
  readFacets,
  searchFilter,
  searchHref,
} from "@/lib/search/query";

describe("search index settings", () => {
  it("ranks the name above the description and facets nested attributes", () => {
    expect(productIndexSettings.searchableAttributes).toEqual(["name", "description"]);
    expect(productIndexSettings.filterableAttributes[2]).toMatchObject({
      attributePatterns: ["attributes.*"],
      features: { facetSearch: true, filter: { equality: true } },
    });
  });
});

describe("search documents", () => {
  it("keeps a decimal price string and treats a missing price as empty", () => {
    const priced = searchDocument({
      sku: "CAP-TWEED",
      name: "Cap",
      slug: "harris-tweed-cap",
      category: "Accessories",
      attributes: { Colour: "Blue", variantGroup: "CAP" },
      description: "Wool cap",
      price: "48.00",
      currency: "GBP",
      tracked: true,
      available: "7",
    });
    expect(priced.price).toBe("48.00");
    expect(priced.attributes).toEqual({ Colour: "Blue" });
    expect(priced.inStock).toBe(true);

    const unpriced = searchDocument({
      ...priced,
      price: null,
      tracked: true,
      available: "0",
    });
    expect(unpriced.price).toBeNull();
    expect(unpriced.inStock).toBe(false);
    expect(inStock(false, null)).toBe(true);
  });
});

describe("search filters", () => {
  it("builds a filter from the query string and ignores the variant group", () => {
    const query = parseSearchQuery(
      new URLSearchParams("q=tweed&category=Accessories&attr.Colour=Blue&attr.variantGroup=CAP&inStock=1"),
    );
    expect(searchFilter(query)).toBe(
      'category = "Accessories" AND inStock = true AND attributes.Colour = "Blue"',
    );
    expect(searchHref(query)).toBe("/search?q=tweed&inStock=1&category=Accessories&attr.Colour=Blue");
  });

  it("reads category and attribute facets", () => {
    expect(
      readFacets({
        category: { Accessories: 1 },
        "attributes.Colour": { Blue: 1 },
        "attributes.variantGroup": { CAP: 1 },
      }),
    ).toEqual([
      { name: "Category", kind: "category", values: [{ value: "Accessories", count: 1 }] },
      { name: "Colour", kind: "attribute", values: [{ value: "Blue", count: 1 }] },
    ]);
  });
});
