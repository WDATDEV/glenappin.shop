import { createHmac } from "node:crypto";

import { describe, expect, it } from "vitest";

import { isDeliveryId, isEventName, stockSkus } from "@/lib/webhooks/payload";
import { verifyErpSignature } from "@/lib/webhooks/signature";

const secret = "local-secret";
const now = 1_700_000_000;

function sign(body: string, timestamp: number, key = secret): string {
  const mac = createHmac("sha256", key).update(`${timestamp}.${body}`).digest("hex");
  return `t=${timestamp},v1=${mac}`;
}

describe("ERP webhook signature", () => {
  const body = JSON.stringify({ type: "stock.changed", data: { skus: ["TEE-NAVY-L"] } });

  it("accepts a fresh hex signature and rejects a bad one", () => {
    expect(verifyErpSignature(body, sign(body, now), secret, now)).toEqual({ ok: true, timestamp: now });
    const wrongKey = verifyErpSignature(body, sign(body, now, "other"), secret, now);
    const tampered = verifyErpSignature(`${body} `, sign(body, now), secret, now);
    expect(wrongKey).toEqual({ ok: false, status: 401 });
    expect(verifyErpSignature(body, null, secret, now)).toEqual({ ok: false, status: 401 });
    expect(tampered).toEqual({ ok: false, status: 401 });
  });

  it("rejects a timestamp older than five minutes", () => {
    expect(verifyErpSignature(body, sign(body, now - 300), secret, now)).toEqual({
      ok: true,
      timestamp: now - 300,
    });
    expect(verifyErpSignature(body, sign(body, now - 301), secret, now)).toEqual({
      ok: false,
      status: 400,
    });
  });

  it("reads stock SKUs and delivery ids", () => {
    expect(stockSkus(JSON.parse(body))).toEqual(["TEE-NAVY-L"]);
    expect(stockSkus({ data: { skus: ["TEE-NAVY-L", "TEE-NAVY-L", "bad sku"] } })).toEqual(["TEE-NAVY-L"]);
    expect(stockSkus({ data: {} })).toEqual([]);
    expect(isEventName("stock.changed")).toBe(true);
    expect(isEventName("order.shipped")).toBe(true);
    expect(isEventName("stock")).toBe(false);
    expect(isDeliveryId("delivery-1")).toBe(true);
    expect(isDeliveryId("")).toBe(false);
  });
});
