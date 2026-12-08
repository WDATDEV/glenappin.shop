import { describe, expect, it } from "vitest";

import {
  cartAction,
  categoryCrumbs,
  priceLabel,
  productUrl,
  stockBadge,
  variantAxes,
  type VariantProduct,
} from "./product-view";

const redM: VariantProduct = {
  sku: "TEE-RED-M",
  slug: "t-shirt-red-m",
  price: "24.00",
  currency: "GBP",
  tracked: true,
  available: "12",
  attributes: { Size: "M", Colour: "Red" },
};

const redL: VariantProduct = {
  ...redM,
  sku: "TEE-RED-L",
  slug: "t-shirt-red-l",
  available: "0",
  attributes: { Size: "L", Colour: "Red" },
};

const navyM: VariantProduct = {
  ...redM,
  sku: "TEE-NAVY-M",
  slug: "t-shirt-navy-m",
  price: "26.00",
  available: "8",
  attributes: { Size: "M", Colour: "Navy" },
};

describe("product price and stock", () => {
  it("formats a decimal price and never turns a missing price into £0.00", () => {
    expect(priceLabel("24.00", "GBP")).toBe("£24.00");
    expect(priceLabel(null, "GBP")).toBe("Contact us");
    expect(priceLabel("24.00", null)).toBe("Contact us");
  });

  it("badges tracked stock and hides untracked stock", () => {
    expect(stockBadge({ tracked: false, available: "0" })).toBeNull();
    expect(stockBadge({ tracked: true, available: "0" })).toBe("Sold out");
    expect(stockBadge({ tracked: true, available: "5" })).toBe("Low stock");
    expect(stockBadge({ tracked: true, available: "6" })).toBe("In stock");
    expect(cartAction({ price: null, currency: "GBP", tracked: true, available: "4" })).toEqual({
      label: "Coming soon",
      disabled: true,
    });
    expect(cartAction({ price: "24.00", currency: "GBP", tracked: true, available: "0" })).toEqual({
      label: "Sold out",
      disabled: true,
    });
  });
});

describe("variants", () => {
  it("links each swatch to the sibling that keeps the other axis", () => {
    const axes = variantAxes(redM, [redL, navyM]);
    const size = axes.find((axis) => axis.name === "Size");
    const colour = axes.find((axis) => axis.name === "Colour");

    expect(size?.values).toEqual([
      { value: "L", href: "/product/TEE-RED-L", current: false, soldOut: true },
      { value: "M", href: "/product/TEE-RED-M", current: true, soldOut: false },
    ]);
    expect(colour?.values).toEqual([
      { value: "Navy", href: "/product/TEE-NAVY-M", current: false, soldOut: false },
      { value: "Red", href: "/product/TEE-RED-M", current: true, soldOut: false },
    ]);
    expect(productUrl(redM)).toBe("/product/TEE-RED-M");
  });

  it("builds category breadcrumbs from the ERP path", () => {
    expect(categoryCrumbs("Clothing / T-shirts")).toEqual([
      { name: "Clothing", href: "/category/clothing" },
      { name: "T-shirts", href: "/category/clothing/t-shirts" },
    ]);
  });
});
