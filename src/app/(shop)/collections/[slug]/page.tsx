import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { ProductCard } from "@/components/shop/ProductCard";
import { Container } from "@/components/ui/Container";
import { getCollectionPage, listCollectionSlugs } from "@/lib/shop/collections";
import { withCanonical } from "@/lib/shop/metadata";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const slugs = await listCollectionSlugs();
  return slugs.filter((slug) => slugPattern.test(slug)).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const slug = (await params).slug.trim().toLowerCase();
  const collection = await getCollectionPage(slug);
  if (!collection) return withCanonical(`/collections/${slug}`, { title: "Collection" });
  return withCanonical(`/collections/${slug}`, {
    title: collection.seo.title,
    description: collection.seo.description,
    openGraph: collection.seo.ogImageUrl
      ? { images: [{ url: collection.seo.ogImageUrl, alt: collection.title }] }
      : undefined,
  });
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const requested = (await params).slug;
  const slug = requested.trim().toLowerCase();
  if (!slugPattern.test(slug)) notFound();
  if (requested !== slug) permanentRedirect(`/collections/${slug}`);

  const collection = await getCollectionPage(slug);
  if (!collection) notFound();

  return (
    <Container className="py-16 md:py-24">
      <h1 className="font-serif text-heading-1">{collection.title}</h1>
      {collection.description ? (
        <p className="mt-4 max-w-xl text-body-l text-neutral-500">{collection.description}</p>
      ) : null}
      {collection.products.length > 0 ? (
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {collection.products.map((product) => (
            <li key={product.sku}>
              <ProductCard product={product} heading="h2" sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-10 max-w-xl text-body-l text-neutral-500">{collection.emptyLabel}</p>
      )}
    </Container>
  );
}
