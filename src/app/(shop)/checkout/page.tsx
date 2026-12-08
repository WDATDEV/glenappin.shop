import type { Metadata } from "next";

import { CheckoutSummary } from "@/components/shop/checkout/CheckoutSummary";
import { PaymentForm } from "@/components/shop/checkout/PaymentForm";
import { PortableText } from "@/components/shop/PortableText";
import { Container } from "@/components/ui/Container";
import { Link } from "@/components/ui/Link";
import { withCanonical } from "@/lib/shop/metadata";
import { getShopPage, shopPageMetadata } from "@/lib/shop/pages";

// TODO: implement once ERP tax/quote gap is resolved — see docs/erp-contract.md §3.

export async function generateMetadata(): Promise<Metadata> {
  const page = await getShopPage("checkout");
  return page ? shopPageMetadata(page, "/checkout") : withCanonical("/checkout", { title: "Checkout" });
}

export default async function CheckoutPage() {
  const page = await getShopPage("checkout");

  return (
    <Container className="py-16 md:py-24">
      <h1 className="font-serif text-heading-1">{page?.title ?? "Checkout"}</h1>
      <div className="mt-4">
        <PortableText value={page?.body} />
      </div>
      <CheckoutSummary payLabel="Pay" emptyLabel="Your bag is empty." />
      <PaymentForm />
      <Link href="/cart" className="mt-8 inline-flex min-h-11 items-center">
        Back to your bag
      </Link>
    </Container>
  );
}
