import type { Metadata } from "next";

import { PaymentStatus } from "@/components/shop/checkout/PaymentStatus";
import { Container } from "@/components/ui/Container";
import { withCanonical } from "@/lib/shop/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return withCanonical("/checkout/complete", { title: "Payment" });
}

export default async function PaymentCompletePage({
  searchParams,
}: {
  searchParams: Promise<{ payment?: string }>;
}) {
  const paymentId = (await searchParams).payment ?? "";

  return (
    <Container className="py-16">
      <h1 className="font-serif text-heading-1">Payment</h1>
      <PaymentStatus paymentId={paymentId} />
    </Container>
  );
}
