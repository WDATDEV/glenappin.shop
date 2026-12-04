import { describe, expect, it } from "vitest";

import { dedupeSlug, slugFor } from "./slug";

describe("slugFor", () => {
  it("builds a slug from the name and sorted attribute values", () => {
    expect(
      slugFor("T-shirt", { Size: "M", Colour: "Red" }),
    ).toBe("t-shirt-red-m");
  });

  it("uses the name alone when there are no attributes", () => {
    expect(slugFor("Harris Tweed Beauly", null)).toBe("harris-tweed-beauly");
  });
});

describe("dedupeSlug", () => {
  it("keeps a slug the same SKU already owns", () => {
    const taken = new Map([["t-shirt-red-m", "TEE-RED-M"]]);
    expect(dedupeSlug("t-shirt-red-m", "TEE-RED-M", taken)).toBe(
      "t-shirt-red-m",
    );
  });

  it("adds -2 then -3 when another SKU owns the base", () => {
    const taken = new Map([
      ["t-shirt-red-m", "OTHER"],
      ["t-shirt-red-m-2", "OTHER-2"],
    ]);
    expect(dedupeSlug("t-shirt-red-m", "TEE-RED-M", taken)).toBe(
      "t-shirt-red-m-3",
    );
  });
});
