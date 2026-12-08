import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AddToCartButton } from "@/components/shop/cart/AddToCartButton";
import { JsonLd } from "@/components/shop/JsonLd";
import { ShopImage } from "@/components/shop/ShopImage";
import { Container } from "@/components/ui/Container";
import { Link } from "@/components/ui/Link";
import { publicEnv } from "@/lib/env";
import { categoryHref, shopProduct } from "@/lib/shop/catalogue";
import { cartAction, priceLabel, productJsonLd, productUrl, stockBadge } from "@/lib/shop/product-view";
import { withCanonical } from "@/lib/shop/metadata";

type Params = { params: Promise<{ sku: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const sku = decodeURIComponent((await params).sku);
  const product = await shopProduct(sku).catch(() => null);
  if (!product) return withCanonical(`/product/${encodeURIComponent(sku)}`, { title: "Product" });
  return withCanonical(productUrl(product), {
    title: product.name,
    description: product.description ?? product.name,
  });
}

export default async function ProductPage({ params }: Params) {
  const sku = decodeURIComponent((await params).sku);
  const product = await shopProduct(sku).catch(() => null);
  if (!product) notFound();
  const action = cartAction({
    price: product.price,
    currency: product.currency,
    tracked: product.tracked === true,
    available: product.available,
  });
  const badge = stockBadge({ tracked: product.tracked === true, available: product.available });
  const attributes = Object.entries(product.attributes ?? {}).filter(([key, value]) => value && !/image|photo|thumbnail|picture|description|details|summary/i.test(key));

  return (
    <Container className="py-12 md:py-16">
      <JsonLd
        data={productJsonLd({
          name: product.name,
          sku: product.sku,
          slug: product.sku,
          description: product.description ?? product.name,
          images: product.imageUrl ? [product.imageUrl] : [],
          price: product.price,
          currency: product.currency,
          tracked: product.tracked === true,
          available: product.available,
          origin: publicEnv.NEXT_PUBLIC_SITE_URL,
        })}
      />
      <p className="text-body-s text-neutral-500">
        <Link href="/shop">Shop</Link>
        {product.category ? (
          <>
            {" / "}
            <Link href={categoryHref(product.category)}>{product.category}</Link>
          </>
        ) : null}
      </p>
      <div className="mt-6 grid gap-10 md:grid-cols-2">
        <div className="relative aspect-square bg-neutral-100">
          <ShopImage src={product.imageUrl} alt={product.imageUrl ? product.name : ""} sizes="(min-width: 768px) 50vw, 100vw" priority />
        </div>
        <div>
          <h1 className="font-serif text-heading-1">{product.name}</h1>
          <p className="mt-3 text-body-s tracking-[0.08em] text-neutral-500 uppercase">{product.sku}</p>
          <p className="mt-4 text-heading-3">{priceLabel(product.price, product.currency)}</p>
          {badge ? <p className="mt-2 text-body-s uppercase">{badge}</p> : null}
          {product.description ? <p className="mt-6 max-w-xl text-body-l text-neutral-700">{product.description}</p> : null}
          {attributes.length > 0 ? (
            <dl className="mt-6 grid gap-2">
              {attributes.map(([key, value]) => (
                <div key={key} className="grid grid-cols-[8rem_1fr] gap-3 text-body-s">
                  <dt className="text-neutral-500">{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <AddToCartButton sku={product.sku} qty="1" disabled={action.disabled} label={action.label} />
          <p className="mt-6 text-body-s text-neutral-500">
            Free UK delivery on orders over £15. Shipping is calculated separately from the product total.
          </p>
        </div>
      </div>
    </Container>
  );
}
