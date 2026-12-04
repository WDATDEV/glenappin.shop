import type { Metadata } from "next";

import { CartPage } from "@/components/shop/cart/CartPage";
import { Container } from "@/components/ui/Container";
import { withCanonical } from "@/lib/shop/metadata";

export const metadata: Metadata = withCanonical("/cart", {
  title: "Your bag",
});

export default function CartRoute() {
  return (
    <Container className="py-10 md:py-16">
      <CartPage />
    </Container>
  );
}
