import type { Metadata } from "next";

import { ProductCard } from "@/components/shop/ProductCard";
import { Container } from "@/components/ui/Container";
import { shopCatalogue, toCard } from "@/lib/shop/catalogue";
import { withCanonical } from "@/lib/shop/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return withCanonical("/shop", {
    title: "Shop",
    description: "Harris Tweed® bags, gifts, and accessories from Glen Appin.",
  });
}

export default async function ShopPage() {
  const catalogue = await shopCatalogue();

  return (
    <Container className="py-12 md:py-16">
      <h1 className="font-serif text-heading-1">Shop</h1>
      {catalogue.items.length === 0 ? (
        <p className="mt-6 text-body-l text-neutral-500">The CRM catalogue is empty.</p>
      ) : (
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
          {catalogue.items.map((product) => (
            <li key={product.sku}>
              <ProductCard product={toCard(product)} heading="h2" />
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
