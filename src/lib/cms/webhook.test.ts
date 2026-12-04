import { createHmac } from "node:crypto";

import { describe, expect, it } from "vitest";

import { sanitySignatureValid, webhookSkus } from "@/lib/cms/webhook";

describe("Sanity webhook", () => {
  it("accepts a signature over the raw body and reads product SKUs", () => {
    const body = JSON.stringify({ _type: "productContent", sku: "CAP-TWEED" });
    const signature = createHmac("sha256", "secret").update(`1700000000.${body}`).digest("base64");
    expect(sanitySignatureValid(body, `t=1700000000,v1=${signature}`, "secret")).toBe(true);
    expect(sanitySignatureValid(body, `t=1700000000,v1=${signature}`, "other")).toBe(false);
    expect(webhookSkus(JSON.parse(body))).toEqual(["CAP-TWEED"]);
    expect(webhookSkus({ _type: "siteSettings", sku: "IGNORED" })).toEqual([]);
  });
});
