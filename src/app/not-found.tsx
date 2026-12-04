import type { Metadata } from "next";

import { Container } from "@/components/ui/Container";
import { Link } from "@/components/ui/Link";
import { getShopPage, shopPageMetadata } from "@/lib/shop/pages";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getShopPage("not-found");
  return page
    ? shopPageMetadata(page)
    : { title: "Page not found", description: "That page is not in the shop." };
}

export default async function NotFound() {
  const page = await getShopPage("not-found");

  return (
    <Container className="py-24">
      <p className="text-body-xs font-semibold tracking-[0.18em] uppercase text-neutral-500">Glen Appin</p>
      <h1 className="mt-4 font-serif text-heading-1">{page?.title ?? "Page not found"}</h1>
      <p className="mt-4 max-w-xl text-body-l text-neutral-500">
        {page?.description ?? "That page is not in the shop."}
      </p>
      <Link href="/" className="mt-8 inline-flex min-h-11 items-center">
        Back to the shop
      </Link>
    </Container>
  );
}
