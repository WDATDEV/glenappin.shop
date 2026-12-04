import { createHmac, timingSafeEqual } from "node:crypto";

const MAX_AGE_SECONDS = 5 * 60;

export type SignatureCheck =
  | { ok: true; timestamp: number }
  | { ok: false; status: 400 | 401 };

export function verifyErpSignature(
  rawBody: string,
  header: string | null,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): SignatureCheck {
  const parts = headerParts(header);
  const timestampText = parts.t;
  const signature = parts.v1;
  if (!timestampText || !signature || !/^\d+$/.test(timestampText)) {
    return { ok: false, status: 401 };
  }
  const timestamp = Number.parseInt(timestampText, 10);
  if (!Number.isSafeInteger(timestamp)) return { ok: false, status: 401 };
  if (!signatureMatches(rawBody, timestampText, signature, secret)) {
    return { ok: false, status: 401 };
  }
  if (nowSeconds - timestamp > MAX_AGE_SECONDS) return { ok: false, status: 400 };
  return { ok: true, timestamp };
}

function headerParts(header: string | null): Record<string, string> {
  const parts: Record<string, string> = {};
  if (!header) return parts;
  for (const piece of header.split(",")) {
    const index = piece.indexOf("=");
    if (index === -1) continue;
    parts[piece.slice(0, index).trim()] = piece.slice(index + 1).trim();
  }
  return parts;
}

function signatureMatches(rawBody: string, timestamp: string, signature: string, secret: string): boolean {
  if (!/^[0-9a-f]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest();
  const actual = Buffer.from(signature, "hex");
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}
