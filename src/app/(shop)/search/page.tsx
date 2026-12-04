import type { Metadata } from "next";

import { ProductCard } from "@/components/shop/ProductCard";
import { Container } from "@/components/ui/Container";
import { Link } from "@/components/ui/Link";
import { withCanonical } from "@/lib/shop/metadata";
import { getSearchPage } from "@/lib/search/engine";
import {
  searchHref,
  toggleAttribute,
  toggleCategory,
  toggleInStock,
  type SearchFacet,
  type SearchQuery,
} from "@/lib/search/query";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const q = firstQuery(await searchParams);
  return withCanonical(q ? `/search?q=${encodeURIComponent(q)}` : "/search", {
    title: q ? `Search: ${q}` : "Search",
    description: q ? `Shop results for ${q}.` : "Search the Glen Appin shop.",
  });
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  let page;
  try {
    page = await getSearchPage(raw);
  } catch (error) {
    console.info("Search unavailable", error instanceof Error ? error.message : "failed");
    return (
      <Container className="py-16">
        <h1 className="font-serif text-heading-2">Search</h1>
        <p className="mt-4 text-body-l text-neutral-500">Search is unavailable right now.</p>
      </Container>
    );
  }

  const searching = page.query.q.length > 0 || page.query.categories.length > 0 || page.query.inStock || Object.keys(page.query.attributes).length > 0;

  return (
    <Container className="py-10 md:py-16">
      <h1 className="font-serif text-heading-1">Search</h1>
      <form action="/search" className="mt-8 max-w-xl">
        <label htmlFor="search-q" className="text-body-s">
          Search the shop
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="search-q"
            name="q"
            type="search"
            defaultValue={page.query.q}
            placeholder="Bags, caps, tweed"
            className="min-h-11 w-full rounded-sm border border-neutral-200 px-3 text-neutral-950 placeholder:text-neutral-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          />
          <button
            type="submit"
            className="inline-flex min-h-11 items-center rounded-sm bg-primary px-5 text-body-xs font-semibold tracking-[0.14em] text-neutral-950 uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Search
          </button>
        </div>
        <HiddenFilters query={page.query} />
      </form>

      {searching ? <Filters query={page.query} facets={page.facets} /> : null}

      {!searching ? (
        <p className="mt-10 max-w-xl text-body-l text-neutral-500">
          Search for a cloth, a colour, or Harris Tweed.
        </p>
      ) : page.products.length === 0 ? (
        <p className="mt-10 max-w-xl text-body-l text-neutral-500">
          No pieces match {page.query.q ? `“${page.query.q}”` : "these filters"}.
        </p>
      ) : (
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {page.products.map((product) => (
            <li key={product.sku}>
              <ProductCard product={product} heading="h2" sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" />
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}

function Filters({ query, facets }: { query: SearchQuery; facets: SearchFacet[] }) {
  return (
    <div className="mt-8 flex flex-col gap-6">
      <Link href={searchHref(toggleInStock(query))} aria-current={query.inStock ? "true" : undefined} className={chipClass(query.inStock)}>
        In stock
      </Link>
      {facets.map((facet) => (
        <fieldset key={facet.name} className="min-w-0">
          <legend className="text-body-xs font-semibold tracking-[0.12em] uppercase">{facet.name}</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {facet.values.map((option) => {
              const selected =
                facet.kind === "category"
                  ? query.categories.includes(option.value)
                  : (query.attributes[facet.name]?.includes(option.value) ?? false);
              const next =
                facet.kind === "category"
                  ? toggleCategory(query, option.value)
                  : toggleAttribute(query, facet.name, option.value);
              return (
                <Link key={option.value} href={searchHref(next)} aria-current={selected ? "true" : undefined} className={chipClass(selected)}>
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

function HiddenFilters({ query }: { query: SearchQuery }) {
  return (
    <>
      {query.inStock ? <input type="hidden" name="inStock" value="1" /> : null}
      {query.categories.map((category) => (
        <input key={category} type="hidden" name="category" value={category} />
      ))}
      {Object.entries(query.attributes).flatMap(([name, values]) =>
        values.map((value) => <input key={`${name}-${value}`} type="hidden" name={`attr.${name}`} value={value} />),
      )}
    </>
  );
}

function chipClass(selected: boolean): string {
  const base = "inline-flex min-h-11 w-fit items-center px-3 text-body-s no-underline hover:no-underline";
  return selected ? `${base} bg-neutral-950 text-neutral-0` : `${base} border border-neutral-200 bg-neutral-0 text-neutral-950`;
}

function firstQuery(input: Record<string, string | string[] | undefined>): string {
  const value = input.q;
  const query = Array.isArray(value) ? value[0] : value;
  return query?.trim().slice(0, 200) ?? "";
}
