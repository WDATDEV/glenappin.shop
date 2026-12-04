import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { PortableText } from "@/components/shop/PortableText";
import { Container } from "@/components/ui/Container";
import { withCanonical } from "@/lib/shop/metadata";
import { getShopPage, listContentSlugs, shopPageMetadata } from "@/lib/shop/pages";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function generateStaticParams(): Promise<{ page: string }[]> {
  const slugs = await listContentSlugs();
  return slugs.map((page) => ({ page }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>;
}): Promise<Metadata> {
  const slug = (await params).page.trim().toLowerCase();
  const page = await getShopPage(slug);
  return page ? shopPageMetadata(page, `/${slug}`) : withCanonical(`/${slug}`, { title: "Page" });
}

export default async function ContentPage({ params }: { params: Promise<{ page: string }> }) {
  const requested = (await params).page;
  const slug = requested.trim().toLowerCase();
  if (!slugPattern.test(slug)) notFound();
  if (requested !== slug) permanentRedirect(`/${slug}`);

  const page = await getShopPage(slug);
  if (!page) notFound();

  return (
    <Container className="py-16 md:py-24">
      <h1 className="font-serif text-heading-1">{page.title}</h1>
      <div className="mt-8">
        <PortableText value={page.body} />
      </div>
    </Container>
  );
}
