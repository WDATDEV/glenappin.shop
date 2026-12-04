import { describe, expect, it } from "vitest";

import { blocksCheckout, decimalChanged, lowStock, soldOut } from "@/lib/cart/rules";
import { addQty, countItems, stepQty, subtotal } from "@/lib/cart/qty";

describe("cart quantities", () => {
  it("adds decimal quantities and rejects a blank amount", () => {
    expect(addQty(null, "1")).toBe("1");
    expect(addQty("1", "2")).toBe("3");
    expect(addQty("1.50", "0.25")).toBe("1.75");
    expect(addQty("1", "0")).toBe("1");
    expect(addQty("1", "nope")).toBe("1");
  });

  it("steps down to removal and sums a subtotal without coercing money", () => {
    expect(stepQty("1", -1)).toBeNull();
    expect(stepQty("2", 1)).toBe("3");
    expect(countItems([{ qty: "2" }, { qty: "1" }])).toBe("3");
    expect(
      subtotal([
        { price: "24.00", qty: "2" },
        { price: "18.00", qty: "1" },
      ]),
    ).toBe("66");
  });
});

describe("cart validation rules", () => {
  it("flags a changed price and a sold-out quantity", () => {
    expect(decimalChanged("24.00", "24.0")).toBe(false);
    expect(decimalChanged("24.00", "26.00")).toBe(true);
    expect(decimalChanged("4", "3")).toBe(true);
    expect(soldOut(true, "0")).toBe(true);
    expect(soldOut(false, "0")).toBe(false);
    expect(lowStock(true, "3", "1")).toBe("Only 3 left");
    expect(blocksCheckout({ price: null, currency: "GBP", tracked: true, available: "4" })).toBe(true);
    expect(blocksCheckout({ price: "24.00", currency: "GBP", tracked: true, available: "0" })).toBe(true);
    expect(blocksCheckout({ price: "24.00", currency: "GBP", tracked: true, available: "3" })).toBe(false);
  });
});
