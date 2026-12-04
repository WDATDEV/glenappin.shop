import { describe, expect, it } from "vitest";

import { breadcrumbJsonLd } from "@/lib/shop/jsonld";
import { productJsonLd } from "@/lib/shop/product-view";

describe("structured data", () => {
  it("keeps the offer price as a decimal string", () => {
    const data = productJsonLd({
      name: "Harris Tweed cap",
      sku: "CAP-TWEED",
      slug: "harris-tweed-cap",
      description: "A Harris Tweed cap.",
      images: [],
      price: "48.00",
      currency: "GBP",
      tracked: true,
      available: "7",
      origin: "http://localhost:3000",
    });
    const offers = data.offers as { price: string; priceCurrency: string; availability: string; url: string };
    expect(offers.price).toBe("48.00");
    expect(typeof offers.price).toBe("string");
    expect(offers.priceCurrency).toBe("GBP");
    expect(offers.availability).toBe("https://schema.org/InStock");
    expect(offers.url).toBe("http://localhost:3000/p/harris-tweed-cap");
  });

  it("marks a sold-out product out of stock and numbers breadcrumbs", () => {
    const data = productJsonLd({
      name: "T-shirt",
      sku: "TEE-RED-L",
      slug: "t-shirt-red-l",
      description: "Red cotton T-shirt.",
      images: [],
      price: "24.00",
      currency: "GBP",
      tracked: true,
      available: "0",
      origin: "http://localhost:3000",
    });
    expect((data.offers as { availability: string }).availability).toBe("https://schema.org/OutOfStock");
    const crumbs = breadcrumbJsonLd("http://localhost:3000", [
      { name: "Home", href: "/" },
      { name: "Clothing", href: "/category/clothing" },
    ]);
    const items = crumbs.itemListElement as { position: number; item: string }[];
    expect(items.map((item) => item.position)).toEqual([1, 2]);
    expect(items[1]?.item).toBe("http://localhost:3000/category/clothing");
  });
});
