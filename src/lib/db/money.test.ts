import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";

import { fmt, parse } from "./money";

describe("parse", () => {
  it("returns a Decimal for a plain decimal string", () => {
    const value = parse("68.50");
    expect(value).toBeInstanceOf(Decimal);
    expect(value.toFixed(2)).toBe("68.50");
  });

  it("keeps integers that Number cannot represent", () => {
    expect(parse("9007199254740993.25").toFixed(2)).toBe(
      "9007199254740993.25",
    );
  });

  it("accepts a leading minus and surrounding spaces", () => {
    expect(parse("  -0.50  ").toFixed(2)).toBe("-0.50");
  });

  it.each(["", " ", "12.3.4", "1e2", "£10", ".5", "10."])(
    "rejects %j",
    (value) => {
      expect(() => parse(value)).toThrow(/decimal string/);
    },
  );
});

describe("fmt", () => {
  it("formats pounds with grouping and two fraction digits", () => {
    expect(fmt("1234.5", "GBP")).toBe("£1,234.50");
    expect(fmt("0", "GBP")).toBe("£0.00");
  });

  it("formats a negative amount with the locale sign", () => {
    expect(fmt("-68.5", "GBP")).toBe("-£68.50");
  });

  it("rounds half up without using Number", () => {
    expect(fmt("1.005", "GBP")).toBe("£1.01");
    expect(fmt("1.004", "GBP")).toBe("£1.00");
  });

  it("uses the currency fraction digits", () => {
    expect(fmt("1234.4", "JPY")).toBe("JP¥1,234");
  });

  it("keeps a large decimal string intact", () => {
    expect(fmt("9007199254740993.25", "GBP")).toBe(
      "£9,007,199,254,740,993.25",
    );
  });
});
