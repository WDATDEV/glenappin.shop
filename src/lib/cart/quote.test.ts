import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const loadCatalogue = vi.fn();

vi.mock("@/lib/crm", () => ({
  loadCatalogue: (...args: unknown[]) => loadCatalogue(...args),
}));

import { quoteCart } from "@/lib/cart/quote";
import type { CartCatalogLine } from "@/lib/cart/catalog";

describe("quoteCart", () => {
  beforeEach(() => {
    loadCatalogue.mockReset();
  });

  it("reads every SKU from one CRM catalogue load", async () => {
    const skus = Array.from({ length: 51 }, (_, index) => `SKU-${index}`);
    loadCatalogue.mockResolvedValue({
      currency: "GBP",
      pricesIncludeTax: true,
      items: skus.map((sku) => ({
        sku,
        name: sku,
        type: "STOCK",
        uom: "EA",
        category: "Hardware",
        attributes: null,
        price: "1.00",
        priceUom: "EA",
        tracked: true,
        available: "1",
      })),
    });
    const catalog: CartCatalogLine[] = skus.map((sku) => ({
      sku,
      name: sku,
      slug: null,
      imageUrl: null,
      price: "1.00",
      currency: "GBP",
      tracked: true,
      available: "1",
    }));

    const quotes = await quoteCart(
      skus.map((sku) => ({ sku })),
      catalog,
    );

    expect(loadCatalogue).toHaveBeenCalledTimes(1);
    expect(quotes).toHaveLength(51);
    expect(quotes[0]).toMatchObject({ sku: "SKU-0", price: "1.00", currency: "GBP", priceChanged: false });
  });

  it("returns no quotes for an empty basket", async () => {
    await expect(quoteCart([], [])).resolves.toEqual([]);
    expect(loadCatalogue).not.toHaveBeenCalled();
  });
});
