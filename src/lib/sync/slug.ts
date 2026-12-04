/** Name plus attribute values, keys sorted so Colour comes before Size. */
export function slugFor(
  name: string,
  attributes: Record<string, string> | null,
): string {
  const parts = [slugify(name)];
  const keys = Object.keys(attributes ?? {}).sort((left, right) =>
    left.localeCompare(right),
  );
  for (const key of keys) {
    const value = attributes?.[key];
    if (value) parts.push(slugify(value));
  }
  const slug = parts.filter(Boolean).join("-");
  return slug || "item";
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** `t-shirt-red-m`, then `t-shirt-red-m-2`, `t-shirt-red-m-3`, … */
export function dedupeSlug(
  base: string,
  sku: string,
  taken: Map<string, string>,
): string {
  const owner = taken.get(base);
  if (!owner || owner === sku) return base;
  let suffix = 2;
  while (taken.get(`${base}-${suffix}`) && taken.get(`${base}-${suffix}`) !== sku) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}
