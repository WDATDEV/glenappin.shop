"use client";

import { useRouter } from "next/navigation";

import { Link } from "@/components/ui/Link";
import {
  categoryHref,
  categorySorts,
  toggleAttribute,
  toggleInStock,
  withSort,
  type CategoryFacet,
  type CategoryQuery,
  type CategorySort,
} from "@/lib/shop/category-tree";

const sortLabels: Record<CategorySort, string> = {
  featured: "Featured",
  "price-asc": "Price, low to high",
  "price-desc": "Price, high to low",
  newest: "Newest",
};

export function CategoryFilters({
  slugPath,
  query,
  facets,
}: {
  slugPath: string;
  query: CategoryQuery;
  facets: CategoryFacet[];
}) {
  const router = useRouter();

  return (
    <div className="mt-8 flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <label className="block text-body-s" htmlFor="category-sort">
          <span className="mb-2 block text-body-xs font-semibold tracking-[0.12em] uppercase">Sort</span>
          <select
            id="category-sort"
            className="min-h-11 border border-neutral-200 bg-neutral-0 px-3 text-body-s"
            value={query.sort}
            onChange={(event) => {
              const sort = categorySorts.find((item) => item === event.target.value) ?? "featured";
              router.push(categoryHref(slugPath, withSort(query, sort)));
            }}
          >
            {categorySorts.map((sort) => (
              <option key={sort} value={sort}>
                {sortLabels[sort]}
              </option>
            ))}
          </select>
        </label>
        <Link
          href={categoryHref(slugPath, toggleInStock(query))}
          aria-current={query.inStock ? "true" : undefined}
          className={chipClass(query.inStock)}
        >
          In stock
        </Link>
      </div>
      {facets.map((facet) => (
        <fieldset key={facet.name} className="min-w-0">
          <legend className="text-body-xs font-semibold tracking-[0.12em] uppercase">{facet.name}</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {facet.values.map((option) => {
              const selected = query.attributes[facet.name]?.includes(option.value) ?? false;
              return (
                <Link
                  key={option.value}
                  href={categoryHref(slugPath, toggleAttribute(query, facet.name, option.value))}
                  aria-current={selected ? "true" : undefined}
                  className={chipClass(selected)}
                >
                  {option.value}
                  <span className="ml-1 text-body-xs">{option.count}</span>
                </Link>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

function chipClass(selected: boolean): string {
  const base =
    "inline-flex min-h-11 items-center px-3 text-body-s no-underline hover:no-underline";
  return selected
    ? `${base} bg-neutral-950 text-neutral-0`
    : `${base} border border-neutral-200 bg-neutral-0 text-neutral-950`;
}
