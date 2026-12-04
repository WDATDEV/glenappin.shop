import { flattenCategoryPaths, foldCategoryTree } from "./category-tree";

export type RedirectRecord = {
  from: string;
  to: string;
};

export type RedirectIndex = {
  byFrom: Map<string, string>;
  slugs: Set<string>;
  categorySlugPaths: Set<string>;
};

export function buildRedirectIndex(
  redirects: RedirectRecord[],
  slugs: string[],
  categories: string[],
): RedirectIndex {
  const byFrom = new Map<string, string>();
  for (const row of redirects) {
    const from = row.from.trim();
    const to = row.to.trim();
    if (!from || !to || !isSafeTarget(to)) continue;
    byFrom.set(from, to);
  }
  const tree = foldCategoryTree(categories.map((category) => ({ category, count: 1 })));
  return {
    byFrom,
    slugs: new Set(slugs),
    categorySlugPaths: new Set(flattenCategoryPaths(tree)),
  };
}

/** `t-shirt-red-m-2` becomes `t-shirt-red-m`. A suffix of 0 or 1 is left alone. */
export function unsuffixSlug(slug: string): string | null {
  const match = slug.match(/^(.*)-([1-9]\d*)$/);
  if (!match?.[1] || !match[2] || match[2] === "1") return null;
  return match[1];
}

export function decideRedirect(pathname: string, index: RedirectIndex): string | null {
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  if (path !== "/" && path.endsWith("/")) return null;

  const direct = index.byFrom.get(path) ?? index.byFrom.get(path.slice(1));
  if (direct) return productTarget(path, direct, index);

  const parts = path.split("/").filter(Boolean);
  const last = parts.at(-1);
  if (!last) return null;

  const renamed = index.byFrom.get(last);
  if (renamed) return productTarget(path, renamed, index);

  if ((path.startsWith("/products/") || path.startsWith("/p/")) && index.slugs.has(last)) {
    return different(path, `/p/${last}`);
  }
  const base = unsuffixSlug(last);
  if (base && (path.startsWith("/products/") || path.startsWith("/p/"))) {
    if (index.slugs.has(base) && !index.slugs.has(last)) return different(path, `/p/${base}`);
    return null;
  }
  if (!base) return null;
  const basePath = `/${[...parts.slice(0, -1), base].join("/")}`;
  if (path.startsWith("/category/")) {
    const slugPath = basePath.slice("/category/".length);
    const requested = path.slice("/category/".length);
    if (index.categorySlugPaths.has(slugPath) && !index.categorySlugPaths.has(requested)) {
      return different(path, basePath);
    }
  }
  return null;
}

const suffixPattern = ":suffix([2-9]|[1-9][0-9]+)";

export function redirectRules(index: RedirectIndex): {
  source: string;
  destination: string;
  statusCode: 301;
}[] {
  const rules = new Map<string, string>();
  const add = (source: string, destination: string | null) => {
    if (!destination || destination === source || rules.has(source)) return;
    rules.set(source, destination);
  };

  for (const from of index.byFrom.keys()) {
    const sources = from.startsWith("/") ? [from] : [`/p/${from}`, `/products/${from}`, `/category/${from}`];
    for (const source of sources) add(source, decideRedirect(source, index));
  }

  for (const slug of index.slugs) {
    add(`/products/${slug}`, `/p/${slug}`);
    if (hasSuffixedAlias(index.slugs, slug)) continue;
    add(`/p/${slug}-${suffixPattern}`, `/p/${slug}`);
    add(`/products/${slug}-${suffixPattern}`, `/p/${slug}`);
  }
  for (const slugPath of index.categorySlugPaths) {
    if (hasSuffixedAlias(index.categorySlugPaths, slugPath)) continue;
    add(`/category/${slugPath}-${suffixPattern}`, `/category/${slugPath}`);
  }

  return [...rules.entries()].map(([source, destination]) => ({
    source,
    destination,
    statusCode: 301,
  }));
}

function hasSuffixedAlias(paths: Set<string>, base: string): boolean {
  const baseParts = base.split("/");
  const baseLast = baseParts.at(-1) ?? "";
  const parent = baseParts.slice(0, -1).join("/");
  for (const path of paths) {
    const parts = path.split("/");
    const last = parts.at(-1) ?? "";
    if (parts.slice(0, -1).join("/") === parent && unsuffixSlug(last) === baseLast) return true;
  }
  return false;
}

function productTarget(path: string, target: string, index: RedirectIndex): string | null {
  const next = applyTarget(path, target);
  if (
    next &&
    !next.startsWith("/p/") &&
    !next.startsWith("/products/") &&
    !next.startsWith("/category/") &&
    index.slugs.has(target)
  ) {
    return different(path, `/p/${target}`);
  }
  return different(path, next);
}

function applyTarget(currentPath: string, target: string): string | null {
  if (!isSafeTarget(target)) return null;
  if (target.startsWith("/")) return target;
  const parts = currentPath.split("/").filter(Boolean);
  if (parts.length === 0) return `/${target}`;
  parts[parts.length - 1] = target;
  return `/${parts.join("/")}`;
}

function different(current: string, next: string | null): string | null {
  if (!next) return null;
  const published = next.startsWith("/products/") ? `/p/${next.slice("/products/".length)}` : next;
  if (!published || published.includes("//") || published === current) return null;
  return published;
}

function isSafeTarget(target: string): boolean {
  return !target.startsWith("//") && !target.includes("://") && !target.includes("\\");
}
