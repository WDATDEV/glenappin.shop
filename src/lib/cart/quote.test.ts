import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/erp", () => ({
  chunk<T>(items: T[], size: number): T[][] {
    const batches: T[][] = [];
    for (let index = 0; index < items.length; index += size) {
      batches.push(items.slice(index, index + size));
    }
    return batches;
  },
  getPrices: vi.fn(async (skus: string[]) => ({
    currency: "GBP",
    pricesIncludeTax: true,
    items: skus.map((sku) => ({ sku, price: "1.00", uom: "EA" })),
  })),
  getAvailability: vi.fn(async (skus: string[]) => ({
    items: skus.map((sku) => ({ sku, tracked: true, available: "1" })),
  })),
}));

import { quoteCart } from "@/lib/cart/quote";
import { getAvailability, getPrices } from "@/lib/erp";
import type { CartCatalogLine } from "@/lib/cart/catalog";

describe("quoteCart", () => {
  beforeEach(() => {
    vi.mocked(getPrices).mockClear();
    vi.mocked(getAvailability).mockClear();
  });

  it("quotes 51 SKUs as two price calls and two availability calls", async () => {
    const skus = Array.from({ length: 51 }, (_, index) => `SKU-${index}`);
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

    expect(getPrices).toHaveBeenCalledTimes(2);
    expect(getAvailability).toHaveBeenCalledTimes(2);
    expect(vi.mocked(getPrices).mock.calls[0]?.[0]).toHaveLength(50);
    expect(vi.mocked(getPrices).mock.calls[1]?.[0]).toHaveLength(1);
    expect(vi.mocked(getAvailability).mock.calls[0]?.[0]).toHaveLength(50);
    expect(vi.mocked(getAvailability).mock.calls[1]?.[0]).toHaveLength(1);
    expect(quotes).toHaveLength(51);
  });
});
