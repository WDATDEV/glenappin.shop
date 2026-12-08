import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProductCard } from "@/components/shop/ProductCard";
import { Container } from "@/components/ui/Container";
import { categoryHref, shopCatalogue, toCard } from "@/lib/shop/catalogue";
import { withCanonical } from "@/lib/shop/metadata";

type Params = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const category = decodeURIComponent((await params).category);
  return withCanonical(categoryHref(category), {
    title: category,
    description: `${category} from the Glen Appin catalogue.`,
  });
}

export default async function CategoryPage({ params }: Params) {
  const category = decodeURIComponent((await params).category);
  const catalogue = await shopCatalogue();
  const products = catalogue.items.filter((item) => item.category?.toLowerCase() === category.toLowerCase());
  if (products.length === 0) notFound();

  return (
    <Container className="py-12 md:py-16">
      <h1 className="font-serif text-heading-1">{products[0]?.category ?? category}</h1>
      <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
        {products.map((product) => (
          <li key={product.sku}>
            <ProductCard product={toCard(product)} heading="h2" />
          </li>
        ))}
      </ul>
    </Container>
  );
}
