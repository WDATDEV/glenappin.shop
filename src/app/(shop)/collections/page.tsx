import type { Metadata } from "next";

import { PortableText } from "@/components/shop/PortableText";
import { Container } from "@/components/ui/Container";
import { Link } from "@/components/ui/Link";
import { getCollectionsIndex } from "@/lib/shop/collections";
import { withCanonical } from "@/lib/shop/metadata";
import { getShopPage, shopPageMetadata } from "@/lib/shop/pages";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getShopPage("collections");
  return page ? shopPageMetadata(page, "/collections") : withCanonical("/collections", { title: "Collections" });
}

export default async function CollectionsPage() {
  const [page, index] = await Promise.all([getShopPage("collections"), getCollectionsIndex()]);

  return (
    <Container className="py-16 md:py-24">
      <h1 className="font-serif text-heading-1">{page?.title ?? "Collections"}</h1>
      <div className="mt-4">
        <PortableText value={page?.body} />
      </div>
      {index.categories.length > 0 ? (
        <section className="mt-12" aria-labelledby="categories-heading">
          <h2 id="categories-heading" className="font-serif text-heading-3">
            Categories
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {index.categories.map((category) => (
              <li key={category.href}>
                <Link href={category.href} className="flex min-h-11 items-baseline justify-between gap-4 no-underline hover:no-underline">
                  <span className="font-serif text-heading-4">{category.title}</span>
                  <span className="text-body-s text-neutral-500">{category.productCount}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {index.collections.length > 0 ? (
        <section className="mt-16" aria-labelledby="curated-heading">
          <h2 id="curated-heading" className="font-serif text-heading-3">
            Curated
          </h2>
          <ul className="mt-6 grid gap-8 sm:grid-cols-2">
            {index.collections.map((collection) => (
              <li key={collection.slug}>
                <Link href={collection.href} className="no-underline hover:no-underline">
                  <span className="font-serif text-heading-4">{collection.title}</span>
                </Link>
                {collection.description ? (
                  <p className="mt-2 max-w-xl text-body-m text-neutral-500">{collection.description}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Container>
  );
}
