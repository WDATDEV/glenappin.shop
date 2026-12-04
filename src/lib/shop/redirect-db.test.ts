import { describe, expect, it } from "vitest";

import { isRedirectCandidate } from "@/lib/shop/redirect-db";

describe("redirect candidates", () => {
  it("checks page GETs and skips APIs, assets, and other methods", () => {
    expect(isRedirectCandidate("GET", "/products/old-tee")).toBe(true);
    expect(isRedirectCandidate("GET", "/old-tee")).toBe(true);
    expect(isRedirectCandidate("GET", "/api/cart/validate")).toBe(false);
    expect(isRedirectCandidate("GET", "/_next/static/chunk.js")).toBe(false);
    expect(isRedirectCandidate("GET", "/favicon.ico")).toBe(false);
    expect(isRedirectCandidate("POST", "/products/old-tee")).toBe(false);
  });
});
