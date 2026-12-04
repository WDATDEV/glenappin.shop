import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { AddToCartButton } from "@/components/shop/cart/AddToCartButton";
import { JsonLd } from "@/components/shop/JsonLd";
import { ProductCard } from "@/components/shop/ProductCard";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { RichText } from "@/components/shop/RichText";
import { Container } from "@/components/ui/Container";
import { Link } from "@/components/ui/Link";
import { publicEnv } from "@/lib/env";
import { categoryRedirect } from "@/lib/shop/category";
import { breadcrumbJsonLd, graphJsonLd } from "@/lib/shop/jsonld";
import { productOgImage, withCanonical } from "@/lib/shop/metadata";
import { getProductPage } from "@/lib/shop/product";
import { cartAction, priceLabel, productUrl, stockBadge } from "@/lib/shop/product-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const slug = (await params).slug.trim().toLowerCase();
  const product = await getProductPage(slug);
  if (!product) return withCanonical(`/p/${slug}`, { title: "Product" });
  const image = product.images.find((item) => item.url)?.url ?? null;
  return withCanonical(productUrl(product), {
    title: product.seo.title,
    description: product.seo.description,
    openGraph: {
      images: [
        {
          url: productOgImage(product.name, image),
          width: 1200,
          height: 630,
          alt: product.name,
        },
      ],
    },
  });
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const requested = (await params).slug;
  const slug = requested.trim().toLowerCase();
  if (!slug) notFound();
  if (requested !== slug) permanentRedirect(productUrl({ sku: slug, slug }));

  const product = await getProductPage(slug);
  if (!product) {
    const destination = await categoryRedirect(`/p/${slug}`);
    if (destination) permanentRedirect(destination);
    notFound();
  }

  const badge = stockBadge(product);
  const action = cartAction(product);
  const origin = publicEnv.NEXT_PUBLIC_SITE_URL;
  const productNode = { ...product.jsonLd };
  delete productNode["@context"];
  const jsonLd = graphJsonLd([
    productNode,
    breadcrumbJsonLd(origin, [
      { name: "Home", href: "/" },
      ...product.crumbs,
      { name: product.name, href: productUrl(product) },
    ]),
  ]);

  return (
    <Container className="py-10 md:py-16">
      <JsonLd data={jsonLd} />
      <div className="grid items-start gap-10 md:grid-cols-2">
        <ProductGallery images={product.images} />
        <div>
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-body-s text-neutral-500">
              <li>
                <Link href="/">Home</Link>
              </li>
              {product.crumbs.map((crumb) => (
                <li key={crumb.href} className="flex items-center gap-2">
                  <span aria-hidden="true">/</span>
                  <Link href={crumb.href}>{crumb.name}</Link>
                </li>
              ))}
              <li className="flex items-center gap-2">
                <span aria-hidden="true">/</span>
                <span aria-current="page" className="text-neutral-950">
                  {product.name}
                </span>
              </li>
            </ol>
          </nav>
          <h1 className="mt-6 font-serif text-heading-1">{product.name}</h1>
          <p className="mt-4 text-body-l">{priceLabel(product.price, product.currency)}</p>
          {badge ? <p className="mt-2 text-body-xs tracking-[0.08em] uppercase">{badge}</p> : null}

          {product.axes.map((axis) => (
            <fieldset key={axis.name} className="mt-8">
              <legend className="text-body-xs font-semibold tracking-[0.12em] uppercase">{axis.name}</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {axis.values.map((choice) => (
                  <Link
                    key={choice.value}
                    href={choice.href}
                    aria-current={choice.current ? "true" : undefined}
                    className={`inline-flex min-h-11 items-center px-3 text-body-s no-underline hover:no-underline ${
                      choice.current
                        ? "bg-neutral-950 text-neutral-0"
                        : "border border-neutral-200 bg-neutral-0 text-neutral-950"
                    } ${choice.soldOut ? "line-through" : ""}`}
                  >
                    {choice.value}
                    {choice.soldOut ? <span className="sr-only">, sold out</span> : null}
                  </Link>
                ))}
              </div>
            </fieldset>
          ))}

          <AddToCartButton sku={product.sku} qty="1" disabled={action.disabled} label={action.label} />

          <div className="mt-10">
            <RichText value={product.description} />
            {Array.isArray(product.description) && product.description.length > 0 ? null : product.fallbackDescription ? (
              <p className="max-w-xl text-body-m text-neutral-500">{product.fallbackDescription}</p>
            ) : null}
          </div>

          <div className="mt-10 divide-y divide-neutral-200 border-y border-neutral-200">
            <Note title="Delivery" body={product.notes.delivery} />
            <Note title="Returns" body={product.notes.returns} />
            <Note title="Materials" body={product.notes.materials} />
          </div>
        </div>
      </div>

      {product.related.length > 0 ? (
        <section className="mt-16" aria-labelledby="related-heading">
          <h2 id="related-heading" className="font-serif text-heading-2">
            Related
          </h2>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
            {product.related.map((item) => (
              <li key={item.sku}>
                <ProductCard product={item} sizes="(min-width: 768px) 25vw, 50vw" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Container>
  );
}

function Note({ title, body }: { title: string; body: string }) {
  return (
    <details className="group py-4">
      <summary className="cursor-pointer text-body-s font-semibold tracking-[0.08em] uppercase">
        {title}
      </summary>
      <p className="mt-3 max-w-xl text-body-m text-neutral-500">{body}</p>
    </details>
  );
}
