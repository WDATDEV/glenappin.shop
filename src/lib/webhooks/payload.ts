const SKU = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;

export function stockSkus(payload: unknown): string[] {
  if (!payload || typeof payload !== "object") return [];
  const data = (payload as { data?: unknown }).data;
  if (!data || typeof data !== "object") return [];
  const skus = (data as { skus?: unknown }).skus;
  if (!Array.isArray(skus)) return [];
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const value of skus) {
    if (typeof value !== "string" || !SKU.test(value) || seen.has(value)) continue;
    seen.add(value);
    unique.push(value);
  }
  return unique;
}

export function isDeliveryId(value: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/.test(value);
}

export function isEventName(value: string): boolean {
  return /^[a-z0-9]+(?:\.[a-z0-9]+)+$/.test(value);
}
