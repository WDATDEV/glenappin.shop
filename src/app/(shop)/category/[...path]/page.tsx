import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";

import { CategoryFilters } from "@/components/shop/CategoryFilters";
import { JsonLd } from "@/components/shop/JsonLd";
import { ProductCard } from "@/components/shop/ProductCard";
import { ProductGridSkeleton } from "@/components/shop/Skeleton";
import { ShopImage, sanityImage } from "@/components/shop/ShopImage";
import { Container } from "@/components/ui/Container";
import { Link } from "@/components/ui/Link";
import { publicEnv } from "@/lib/env";
import { categoryRedirect, crumbsFor, getCategoryPage, getCategoryTree } from "@/lib/shop/category";
import { breadcrumbJsonLd } from "@/lib/shop/jsonld";
import { withCanonical } from "@/lib/shop/metadata";
import {
  categorySearchKey,
  categoryStaticParams,
  findCategory,
  flattenCategoryPaths,
  hasCategoryFilters,
  normalizeSlugPath,
  parseCategorySearch,
} from "@/lib/shop/category-tree";

export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const paths = flattenCategoryPaths(await getCategoryTree());
    return categoryStaticParams(paths);
  } catch (error) {
    console.info(
      "Category static params unavailable",
      error instanceof Error ? error.message : "failed",
    );
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ path: string[] }>;
}): Promise<Metadata> {
  const slugPath = normalizeSlugPath((await params).path);
  if (!slugPath) return { title: "Category", description: "Shop Glen Appin." };
  const tree = await getCategoryTree();
  const node = findCategory(tree, slugPath);
  const fallback = {
    title: node?.name ?? "Category",
    description: node ? `Shop ${node.name} at Glen Appin.` : "Shop Glen Appin.",
  };
  const page = await Promise.race([
    getCategoryPage(slugPath, "").catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 200)),
  ]);
  if (!page) return withCanonical(`/category/${slugPath}`, fallback);
  return withCanonical(`/category/${slugPath}`, {
    title: page.seo.title || fallback.title,
    description: page.seo.description || fallback.description,
    openGraph: page.seo.ogImageUrl
      ? { images: [{ url: page.seo.ogImageUrl, alt: page.imageAlt }] }
      : undefined,
  });
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const segments = (await params).path;
  const slugPath = normalizeSlugPath(segments);
  if (!slugPath) notFound();
  if (segments.join("/") !== slugPath) permanentRedirect(`/category/${slugPath}`);

  const tree = await getCategoryTree();
  const node = findCategory(tree, slugPath);
  if (!node) {
    const destination = await categoryRedirect(`/category/${slugPath}`);
    if (destination) permanentRedirect(destination);
    notFound();
  }
  const crumbs = crumbsFor(tree, slugPath);
  const origin = publicEnv.NEXT_PUBLIC_SITE_URL;

  return (
    <Container className="py-10 md:py-16">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          ...breadcrumbJsonLd(origin, [{ name: "Home", href: "/" }, ...crumbs]),
        }}
      />
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-2 text-body-s text-neutral-500">
          <li>
            <Link href="/">Home</Link>
          </li>
          {crumbs.map((crumb, index) => {
            const current = index === crumbs.length - 1;
            return (
              <li key={crumb.href} className="flex items-center gap-2">
                <span aria-hidden="true">/</span>
                {current ? (
                  <span aria-current="page" className="text-neutral-950">
                    {crumb.name}
                  </span>
                ) : (
                  <Link href={crumb.href}>{crumb.name}</Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <h1 className="mt-8 font-serif text-heading-1">{node.name}</h1>
      <Suspense fallback={<ProductGridSkeleton count={8} label="Loading pieces" />}>
        <CategoryCatalogue slugPath={slugPath} searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function CategoryCatalogue({
  slugPath,
  searchParams,
}: {
  slugPath: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = parseCategorySearch(await searchParams);
  const page = await getCategoryPage(slugPath, categorySearchKey(query));
  if (!page) notFound();

  const image = sanityImage(page.imageUrl);
  const filteredOut = page.products.length === 0 && (page.total > 0 || hasCategoryFilters(query));

  return (
    <>
      {page.description ? (
        <p className="mt-4 max-w-xl text-body-l text-neutral-500">{page.description}</p>
      ) : null}
      {image ? (
        <div className="relative mt-8 min-h-56 bg-neutral-100 md:max-w-[50%]">
          <ShopImage src={image} alt={page.imageAlt} sizes="(min-width: 768px) 40vw, 100vw" />
        </div>
      ) : null}
      {page.children.length > 0 ? (
        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
          {page.children.map((child) => (
            <li key={child.href}>
              <Link href={child.href} className="text-body-m">
                {child.name}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <CategoryFilters slugPath={slugPath} query={query} facets={page.facets} />
      {page.products.length > 0 ? (
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {page.products.map((product) => (
            <li key={product.sku}>
              <ProductCard
                product={product}
                heading="h2"
                sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-10 max-w-xl text-body-l text-neutral-500">
          {filteredOut ? "No pieces match these filters." : "No pieces in this category yet."}
          {filteredOut ? (
            <>
              {" "}
              <Link href={`/category/${slugPath}`}>Clear filters</Link>
            </>
          ) : null}
        </p>
      )}
    </>
  );
}
