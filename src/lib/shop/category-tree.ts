import { slugify } from "../sync/slug";

export const CATEGORY_STATIC_CAP = 200;

export const categorySorts = ["featured", "price-asc", "price-desc", "newest"] as const;

export type CategorySort = (typeof categorySorts)[number];

export type CategoryNode = {
  name: string;
  path: string;
  slugPath: string;
  children: CategoryNode[];
  productCount: number;
};

export type CategoryQuery = {
  sort: CategorySort;
  inStock: boolean;
  attributes: Record<string, string[]>;
};

export type CategoryFacet = {
  name: string;
  values: { value: string; count: number }[];
};

export const defaultCategoryQuery: CategoryQuery = {
  sort: "featured",
  inStock: false,
  attributes: {},
};

type CountedCategory = {
  category: string;
  count: number;
};

type MutableNode = {
  name: string;
  path: string;
  slugPath: string;
  children: Map<string, MutableNode>;
  direct: number;
};

/** A product category matches a page path when it is that path or a descendant segment. */
export function matchesCategory(category: string | null, path: string): boolean {
  if (!category) return false;
  if (category === path) return true;
  return category.startsWith(`${path} / `);
}

/** LIKE pattern for `path%`, with `%`, `_`, and `\` escaped. The trailing `%` is the wildcard. */
export function categoryLikePattern(path: string): string {
  return `${escapeLike(path)}%`;
}

/** LIKE pattern for descendants only: `path / %`. */
export function categoryDescendantLikePattern(path: string): string {
  return `${escapeLike(`${path} / `)}%`;
}

export function escapeLike(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

export function foldCategoryTree(rows: CountedCategory[]): CategoryNode[] {
  const root = new Map<string, MutableNode>();

  for (const row of rows) {
    const parts = row.category
      .split("/")
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length === 0 || parts.some((part) => !slugify(part))) continue;

    let level = root;
    const names: string[] = [];
    let node: MutableNode | undefined;
    for (const name of parts) {
      names.push(name);
      const existing = level.get(name);
      node =
        existing ??
        ({
          name,
          path: names.join(" / "),
          slugPath: names.map((part) => slugify(part)).join("/"),
          children: new Map(),
          direct: 0,
        } satisfies MutableNode);
      if (!existing) level.set(name, node);
      level = node.children;
    }
    if (node) node.direct += row.count;
  }

  return seal(root);
}

export function flattenCategoryPaths(nodes: CategoryNode[]): string[] {
  const paths: string[] = [];
  const walk = (list: CategoryNode[]) => {
    for (const node of list) {
      paths.push(node.slugPath);
      walk(node.children);
    }
  };
  walk(nodes);
  return paths;
}

export function findCategory(nodes: CategoryNode[], slugPath: string): CategoryNode | null {
  const target = slugPath.split("/").filter(Boolean).join("/");
  const walk = (list: CategoryNode[]): CategoryNode | null => {
    for (const node of list) {
      if (node.slugPath === target) return node;
      const child = walk(node.children);
      if (child) return child;
    }
    return null;
  };
  return walk(nodes);
}

export function categoryCrumbs(nodes: CategoryNode[], slugPath: string): CategoryNode[] {
  const target = slugPath.split("/").filter(Boolean);
  const crumbs: CategoryNode[] = [];
  let level = nodes;
  for (let index = 0; index < target.length; index += 1) {
    const slug = target.slice(0, index + 1).join("/");
    const node = level.find((item) => item.slugPath === slug);
    if (!node) return [];
    crumbs.push(node);
    level = node.children;
  }
  return crumbs;
}

export function categoryStaticParams(slugPaths: string[]): { path: string[] }[] {
  if (slugPaths.length > CATEGORY_STATIC_CAP) return [];
  return slugPaths.map((slugPath) => ({
    path: slugPath.split("/").filter(Boolean),
  }));
}

export function normalizeSlugPath(segments: string[]): string | null {
  if (segments.length === 0) return null;
  const parts = segments.map((segment) => segment.trim().toLowerCase()).filter(Boolean);
  if (parts.length !== segments.length) return null;
  if (parts.some((part) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(part))) return null;
  return parts.join("/");
}

export function parseCategorySearch(
  input: Record<string, string | string[] | undefined> | URLSearchParams,
): CategoryQuery {
  const entries = searchEntries(input);
  const sortValue = firstValue(entries, "sort");
  const sort = categorySorts.find((item) => item === sortValue) ?? "featured";
  const attributes: Record<string, string[]> = {};

  for (const [key, value] of entries) {
    if (!key.startsWith("attr.")) continue;
    const name = key.slice("attr.".length).trim();
    if (!isAttributeName(name)) continue;
    const values = attributes[name] ?? [];
    for (const item of toList(value)) {
      const trimmed = item.trim();
      if (!trimmed || trimmed.length > 80 || values.includes(trimmed) || values.length >= 12) continue;
      values.push(trimmed);
    }
    if (values.length > 0) attributes[name] = values;
    if (Object.keys(attributes).length > 8) break;
  }

  return {
    sort,
    inStock: firstValue(entries, "inStock") === "1",
    attributes,
  };
}

export function categorySearchKey(query: CategoryQuery): string {
  const params = new URLSearchParams();
  if (query.sort !== "featured") params.set("sort", query.sort);
  if (query.inStock) params.set("inStock", "1");
  for (const name of Object.keys(query.attributes).sort((left, right) => left.localeCompare(right))) {
    for (const value of [...(query.attributes[name] ?? [])].sort((left, right) => left.localeCompare(right))) {
      params.append(`attr.${name}`, value);
    }
  }
  return params.toString();
}

export function categoryHref(slugPath: string, query: CategoryQuery): string {
  const key = categorySearchKey(query);
  return key ? `/category/${slugPath}?${key}` : `/category/${slugPath}`;
}

export function withSort(query: CategoryQuery, sort: CategorySort): CategoryQuery {
  return { ...query, sort };
}

export function toggleAttribute(query: CategoryQuery, name: string, value: string): CategoryQuery {
  const current = query.attributes[name] ?? [];
  const nextValues = current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current, value];
  const attributes = { ...query.attributes };
  if (nextValues.length === 0) delete attributes[name];
  else attributes[name] = nextValues;
  return { ...query, attributes };
}

export function toggleInStock(query: CategoryQuery): CategoryQuery {
  return { ...query, inStock: !query.inStock };
}

export function hasCategoryFilters(query: CategoryQuery): boolean {
  return query.inStock || Object.keys(query.attributes).length > 0;
}

function seal(level: Map<string, MutableNode>): CategoryNode[] {
  return [...level.values()]
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((node) => {
      const children = seal(node.children);
      const productCount = node.direct + children.reduce((sum, child) => sum + child.productCount, 0);
      return {
        name: node.name,
        path: node.path,
        slugPath: node.slugPath,
        children,
        productCount,
      };
    });
}

function searchEntries(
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

function firstValue(entries: [string, string | string[]][], key: string): string | undefined {
  const found = entries.find(([name]) => name === key)?.[1];
  const value = Array.isArray(found) ? found[0] : found;
  return value?.trim() || undefined;
}

function toList(value: string | string[]): string[] {
  return Array.isArray(value) ? value : [value];
}

function isAttributeName(name: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9 _-]{0,39}$/.test(name);
}
