import type { Metadata } from "next";

import { JsonLd } from "@/components/shop/JsonLd";
import { NewsletterForm } from "@/components/shop/layout/NewsletterForm";
import { ProductCard } from "@/components/shop/ProductCard";
import { ShopImage, sanityImage } from "@/components/shop/ShopImage";
import { Container } from "@/components/ui/Container";
import { Link } from "@/components/ui/Link";
import { publicEnv } from "@/lib/env";
import { getHomePage } from "@/lib/shop/home";
import { siteJsonLd } from "@/lib/shop/jsonld";
import { withCanonical } from "@/lib/shop/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const home = await getHomePage();
  return withCanonical("/", {
    title: home.seo.title,
    description: home.seo.description,
    openGraph: home.seo.ogImageUrl
      ? { images: [{ url: home.seo.ogImageUrl, alt: home.hero.imageAlt }] }
      : undefined,
  });
}

export default async function HomePage() {
  const home = await getHomePage();
  const heroImage = sanityImage(home.hero.imageUrl);

  return (
    <>
      <JsonLd data={siteJsonLd(publicEnv.NEXT_PUBLIC_SITE_URL, "Glen Appin")} />
      <section className="relative flex min-h-[70vh] items-end" aria-labelledby="hero-heading">
        <ShopImage
          src={heroImage}
          alt={home.hero.imageAlt}
          sizes="100vw"
          priority
        />
        {heroImage ? (
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-neutral-950/75 via-neutral-950/20 to-transparent" />
        ) : null}
        <Container className={`relative z-10 py-16 md:py-24 ${heroImage ? "text-neutral-0" : "text-neutral-950"}`}>
          <p className={`text-body-xs font-semibold tracking-[0.18em] uppercase ${heroImage ? "text-neutral-0" : "text-neutral-500"}`}>
            Harris Tweed
          </p>
          <h1 id="hero-heading" className="mt-4 max-w-3xl font-serif text-heading-1 font-medium">
            {home.hero.headline}
          </h1>
          <p className={`mt-4 max-w-xl text-body-l ${heroImage ? "text-neutral-0" : "text-neutral-500"}`}>
            {home.hero.subhead}
          </p>
          <Link
            href={home.hero.ctaHref}
            className="mt-8 inline-flex min-h-11 items-center bg-primary px-5 text-body-xs font-semibold tracking-[0.14em] text-neutral-950 no-underline uppercase hover:bg-primary-deep hover:no-underline"
          >
            {home.hero.ctaLabel}
          </Link>
        </Container>
      </section>

      <section className="py-16 md:py-24" aria-labelledby="featured-heading">
        <Container>
          <h2 id="featured-heading" className="font-serif text-heading-2">
            Featured
          </h2>
          {home.featured.length > 0 ? (
            <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
              {home.featured.map((product) => (
                <li key={product.sku}>
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-8 max-w-xl text-body-l text-neutral-500">
              No featured pieces yet. They will appear here once the catalogue is synced.
            </p>
          )}
        </Container>
      </section>

      <section className="bg-neutral-0 py-16 md:py-24" aria-labelledby="categories-heading">
        <Container>
          <h2 id="categories-heading" className="font-serif text-heading-2">
            Shop by category
          </h2>
          {home.categories.length > 0 ? (
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {home.categories.map((tile) => {
                const image = sanityImage(tile.imageUrl);
                return (
                <li key={tile.href}>
                  <Link
                    href={tile.href}
                    className="group relative flex min-h-56 items-end overflow-hidden bg-neutral-100 p-6 no-underline hover:no-underline"
                  >
                    <ShopImage
                      src={image}
                      alt={tile.imageAlt === tile.title ? "" : tile.imageAlt}
                      sizes="(min-width: 1024px) 25vw, 50vw"
                    />
                    {image ? (
                      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-neutral-950/70 to-transparent" />
                    ) : null}
                    <span className={`relative font-serif text-heading-3 ${image ? "text-neutral-0" : "text-neutral-950"}`}>
                      {tile.title}
                    </span>
                  </Link>
                </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-8 text-body-l text-neutral-500">
              Categories will appear here once the catalogue is synced.
            </p>
          )}
        </Container>
      </section>

      <section aria-label="Why Glen Appin" className="border-y border-neutral-200">
        <Container>
          <ul className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
            {home.trust.map((label, index) => (
              <li key={`${label}-${index}`} className="flex items-center gap-4">
                <TrustIcon index={index} />
                <p className="text-body-s font-semibold tracking-[0.04em]">{label}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="py-16 md:py-24" aria-labelledby="editorial-heading">
        <Container className="grid items-center gap-10 md:grid-cols-2">
        <div className="relative min-h-80 bg-neutral-100">
          <ShopImage
            src={sanityImage(home.editorial.imageUrl)}
            alt={home.editorial.imageAlt}
            sizes="(min-width: 768px) 50vw, 100vw"
          />
        </div>
        <div>
          <h2 id="editorial-heading" className="font-serif text-heading-2">
            {home.editorial.heading}
          </h2>
          <p className="mt-4 max-w-xl text-body-l text-neutral-500">{home.editorial.paragraph}</p>
        </div>
        </Container>
      </section>

      <section className="border-t border-neutral-200 bg-neutral-0" aria-label="Shop newsletter">
        <Container className="max-w-xl py-16 md:py-24">
          <h2 id="home-newsletter-heading" className="font-serif text-heading-2">
            Newsletter
          </h2>
          <p className="mt-4 text-body-m text-neutral-500">
            Notes on new Harris Tweed, mill visits, and the shop.
          </p>
          <div className="mt-6">
            <NewsletterForm id="home-newsletter-email" />
          </div>
        </Container>
      </section>
    </>
  );
}

function TrustIcon({ index }: { index: number }) {
  const common = "h-8 w-8 shrink-0";
  if (index === 1) {
    return (
      <svg aria-hidden="true" viewBox="0 0 32 32" className={common}>
        <path d="M4 20h16l2-6H8L6 8H2" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="11" cy="24" r="1.6" fill="currentColor" />
        <circle cx="20" cy="24" r="1.6" fill="currentColor" />
      </svg>
    );
  }
  if (index === 2) {
    return (
      <svg aria-hidden="true" viewBox="0 0 32 32" className={common}>
        <path d="M8 12a8 8 0 1 1 2 5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8 8v5h5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  if (index === 3) {
    return (
      <svg aria-hidden="true" viewBox="0 0 32 32" className={common}>
        <path d="M16 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M9 23c1.2-3 3.6-4.5 7-4.5s5.8 1.5 7 4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={common}>
      <circle cx="16" cy="16" r="8" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="16" cy="16" r="2.2" fill="currentColor" />
    </svg>
  );
}
