import { createHmac, timingSafeEqual } from "node:crypto";

export function sanitySignatureValid(body: string, header: string | null, secret: string): boolean {
  if (!header || !secret) return false;
  const parts: Record<string, string> = {};
  for (const piece of header.split(",")) {
    const index = piece.indexOf("=");
    if (index === -1) continue;
    parts[piece.slice(0, index).trim()] = piece.slice(index + 1).trim();
  }
  const timestamp = parts.t;
  const signature = parts.v1;
  if (!timestamp || !signature || !/^\d+$/.test(timestamp)) return false;

  const expected = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("base64");
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function webhookSkus(body: unknown): string[] {
  const skus: string[] = [];
  collect(body, skus);
  return [...new Set(skus)];
}

function collect(body: unknown, skus: string[]) {
  if (!body || typeof body !== "object") return;
  if (Array.isArray(body)) {
    for (const item of body) collect(item, skus);
    return;
  }
  const record = body as Record<string, unknown>;
  const type = record._type;
  if (type !== undefined && type !== "productContent") return;
  pushSku(skus, record.sku);
  if (Array.isArray(record.skus)) {
    for (const sku of record.skus) pushSku(skus, sku);
  }
  if ("result" in record) collect(record.result, skus);
}

function pushSku(skus: string[], value: unknown) {
  if (typeof value !== "string") return;
  const sku = value.trim();
  if (sku && sku.length <= 80) skus.push(sku);
}
