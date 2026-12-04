export const PRODUCT_INDEX = "products";

export const productIndexSettings = {
  searchableAttributes: ["name", "description"],
  filterableAttributes: [
    "category",
    "inStock",
    {
      attributePatterns: ["attributes.*"],
      features: {
        facetSearch: true,
        filter: { equality: true, comparison: false },
      },
    },
  ],
} satisfies {
  searchableAttributes: string[];
  filterableAttributes: (
    | string
    | {
        attributePatterns: string[];
        features: { facetSearch: boolean; filter: { equality: boolean; comparison: boolean } };
      }
  )[];
};

const ATTRIBUTE_NAME = /^[A-Za-z][A-Za-z0-9_-]{0,39}$/;

export type SearchQuery = {
  q: string;
  categories: string[];
  attributes: Record<string, string[]>;
  inStock: boolean;
};

export type SearchFacet = {
  name: string;
  kind: "category" | "attribute";
  values: { value: string; count: number }[];
};

export function parseSearchQuery(
  input: Record<string, string | string[] | undefined> | URLSearchParams,
): SearchQuery {
  const entries = entriesOf(input);
  const categories: string[] = [];
  const attributes: Record<string, string[]> = {};

  for (const [key, value] of entries) {
    if (key === "category") {
      for (const item of toList(value)) pushLimited(categories, item, 80, 8);
      continue;
    }
    if (!key.startsWith("attr.")) continue;
    const name = key.slice("attr.".length).trim();
    if (!isAttributeName(name)) continue;
    const values = attributes[name] ?? [];
    for (const item of toList(value)) pushLimited(values, item, 80, 12);
    if (values.length > 0) attributes[name] = values;
    if (Object.keys(attributes).length > 8) break;
  }

  return {
    q: (first(entries, "q") ?? "").slice(0, 200),
    categories,
    attributes,
    inStock: first(entries, "inStock") === "1",
  };
}

export function hasSearch(query: SearchQuery): boolean {
  return query.q.length > 0 || query.categories.length > 0 || query.inStock || Object.keys(query.attributes).length > 0;
}

export function searchHref(query: SearchQuery): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.inStock) params.set("inStock", "1");
  for (const category of query.categories) params.append("category", category);
  for (const name of Object.keys(query.attributes).sort((left, right) => left.localeCompare(right))) {
    for (const value of query.attributes[name] ?? []) params.append(`attr.${name}`, value);
  }
  const key = params.toString();
  return key ? `/search?${key}` : "/search";
}

export function toggleCategory(query: SearchQuery, category: string): SearchQuery {
  const categories = query.categories.includes(category)
    ? query.categories.filter((item) => item !== category)
    : [...query.categories, category];
  return { ...query, categories };
}

export function toggleAttribute(query: SearchQuery, name: string, value: string): SearchQuery {
  const current = query.attributes[name] ?? [];
  const nextValues = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
  const attributes = { ...query.attributes };
  if (nextValues.length === 0) delete attributes[name];
  else attributes[name] = nextValues;
  return { ...query, attributes };
}

export function toggleInStock(query: SearchQuery): SearchQuery {
  return { ...query, inStock: !query.inStock };
}

export function searchFilter(query: SearchQuery): string | undefined {
  const groups: string[] = [];
  if (query.categories.length > 0) {
    groups.push(joinOr(query.categories.map((category) => `category = ${quote(category)}`)));
  }
  if (query.inStock) groups.push("inStock = true");
  for (const [name, values] of Object.entries(query.attributes)) {
    if (!isAttributeName(name) || values.length === 0) continue;
    groups.push(joinOr(values.map((value) => `attributes.${name} = ${quote(value)}`)));
  }
  return groups.length > 0 ? groups.join(" AND ") : undefined;
}

export function readFacets(distribution: Record<string, Record<string, number>> | undefined): SearchFacet[] {
  if (!distribution) return [];
  const facets: SearchFacet[] = [];
  const category = distribution.category;
  if (category) facets.push({ name: "Category", kind: "category", values: facetValues(category) });
  for (const [key, values] of Object.entries(distribution)) {
    if (!key.startsWith("attributes.")) continue;
    const name = key.slice("attributes.".length);
    if (!isAttributeName(name)) continue;
    facets.push({ name, kind: "attribute", values: facetValues(values) });
  }
  return facets;
}

function facetValues(values: Record<string, number>): { value: string; count: number }[] {
  return Object.entries(values)
    .map(([value, count]) => ({ value, count }))
    .filter((item) => item.value.trim() && Number.isInteger(item.count))
    .sort((left, right) => left.value.localeCompare(right.value));
}

function joinOr(parts: string[]): string {
  return parts.length > 1 ? `(${parts.join(" OR ")})` : (parts[0] ?? "");
}

function quote(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function isAttributeName(name: string): boolean {
  return name !== "variantGroup" && ATTRIBUTE_NAME.test(name);
}

function pushLimited(list: string[], value: string, maxLength: number, maxItems: number) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength || list.includes(trimmed) || list.length >= maxItems) return;
  list.push(trimmed);
}

function entriesOf(
  input: Record<string, string | string[] | undefined> | URLSearchParams,
): [string, string | string[]][] {
  if (input instanceof URLSearchParams) {
    const grouped = new Map<string, string[]>();
    for (const [key, value] of input.entries()) {
      const list = grouped.get(key) ?? [];
      list.push(value);
      grouped.set(key, list);
    }
    return [...grouped.entries()].map(([key, values]) => [key, values.length === 1 ? (values[0] ?? "") : values]);
  }
  return Object.entries(input).flatMap(([key, value]) => (value === undefined ? [] : [[key, value]]));
}

function first(entries: [string, string | string[]][], key: string): string | undefined {
  const found = entries.find(([name]) => name === key)?.[1];
  const value = Array.isArray(found) ? found[0] : found;
  return value?.trim() || undefined;
}

function toList(value: string | string[]): string[] {
  return Array.isArray(value) ? value : [value];
}
