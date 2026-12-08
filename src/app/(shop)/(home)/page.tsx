import type { Metadata } from "next";

import { JsonLd } from "@/components/shop/JsonLd";
import { NewsletterForm } from "@/components/shop/layout/NewsletterForm";
import { ProductCard } from "@/components/shop/ProductCard";
import { Container } from "@/components/ui/Container";
import { Link } from "@/components/ui/Link";
import { publicEnv } from "@/lib/env";
import { categoriesOf, categoryHref, shopCatalogue, toCard, type ShopProduct } from "@/lib/shop/catalogue";
import { siteJsonLd } from "@/lib/shop/jsonld";
import { withCanonical } from "@/lib/shop/metadata";

const trust = [
  { label: "Genuine Harris Tweed®", icon: "orb" },
  { label: "Free UK Delivery Over £15", icon: "van" },
  { label: "30-Day Hassle-Free Returns", icon: "return" },
  { label: "UK-Based Support", icon: "shield" },
] as const;

const reviews = [
  { quote: "Beautiful quality and craftsmanship", name: "Customer review" },
  { quote: "Super customer service", name: "Customer review" },
  { quote: "So in love with my new bag!", name: "Customer review" },
];

const faqs = [
  {
    question: "What is Harris Tweed®?",
    answer: "Harris Tweed® is cloth handwoven by islanders at their homes in the Outer Hebrides of Scotland, and finished in the Outer Hebrides.",
  },
  {
    question: "Can I use Harris Tweed® in the rain?",
    answer: "Harris Tweed® is a wool cloth. Light rain beads for a while. Let a wet bag dry naturally, away from direct heat.",
  },
  {
    question: "How long does delivery take?",
    answer: "UK orders usually leave East Kilbride within 1–2 working days. Delivery is free on UK orders over £15.",
  },
  {
    question: "How do I return an item?",
    answer: "Unworn items can be returned within 30 days. Email sales@glenappin.shop and we will tell you how to send the parcel back.",
  },
  {
    question: "When will I receive my refund?",
    answer: "Refunds are sent after the return is checked, usually within 7 business days.",
  },
  {
    question: "What payment methods do you accept?",
    answer: "Cards are taken through the CRM checkout. The amount you pay is the product total. Shipping is not included in that charge.",
  },
];

export async function generateMetadata(): Promise<Metadata> {
  return withCanonical("/", {
    title: "Glen Appin | Beautiful Harris Tweed® bags and accessories",
    description: "Genuine Harris Tweed® bags, gifts, and accessories from Glen Appin of Scotland. Free UK delivery over £15.",
  });
}

export default async function HomePage() {
  const catalogue = await shopCatalogue();
  const groups = categoriesOf(catalogue.items).slice(0, 4).map((category) => ({
    category,
    products: catalogue.items.filter((item) => item.category === category).slice(0, 8),
  }));

  return (
    <>
      <JsonLd data={siteJsonLd(publicEnv.NEXT_PUBLIC_SITE_URL, "Glen Appin")} />
      <section className="relative flex min-h-[32rem] items-end bg-neutral-950 text-neutral-0 md:min-h-[40rem]" aria-labelledby="hero-heading">
        <video className="absolute inset-0 h-full w-full object-cover md:hidden" autoPlay muted loop playsInline>
          <source src="/brand/hero-mobile.mp4" type="video/mp4" />
        </video>
        <video className="absolute inset-0 hidden h-full w-full object-cover md:block" autoPlay muted loop playsInline>
          <source src="/brand/hero-desktop.mp4" type="video/mp4" />
        </video>
        <Container className="relative z-10 pb-16 pt-28 md:pb-20">
          <h1 id="hero-heading" className="text-xl font-medium md:text-2xl">
            Harris Tweed® Collection
          </h1>
          <Link
            href="/product-category/Harris%20Tweed"
            className="mt-4 inline-flex h-9 items-center bg-primary px-4 text-xs font-semibold tracking-[0.06em] text-neutral-950 no-underline uppercase hover:bg-primary-deep hover:text-neutral-950 hover:no-underline"
          >
            Shop now
          </Link>
        </Container>
      </section>

      <section aria-label="Why Glen Appin" className="border-b border-neutral-200 bg-neutral-0">
        <Container>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-neutral-200">
            {trust.map((item) => (
              <li key={item.label} className="flex items-center justify-center gap-3 py-5 text-sm font-medium">
                <TrustIcon name={item.icon} />
                {item.label}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {groups.length > 0 ? (
        groups.map((group) => (
          <ProductGroup key={group.category} category={group.category} products={group.products} />
        ))
      ) : (
        <section className="bg-neutral-0 py-10" aria-labelledby="handbags-heading">
          <Container>
            <div className="flex items-center justify-between gap-4">
              <h2 id="handbags-heading" className="text-3xl font-medium text-neutral-950 md:text-4xl">
                Harris Tweed® Handbags
              </h2>
              <div className="flex gap-2">
                <button type="button" aria-label="Previous" className="h-10 w-10 border border-neutral-200 text-lg" disabled>
                  ‹
                </button>
                <button type="button" aria-label="Next" className="h-10 w-10 border border-neutral-200 text-lg" disabled>
                  ›
                </button>
              </div>
            </div>
            <p className="mt-8 text-body-m text-neutral-500">Products appear here from the CRM catalogue.</p>
          </Container>
        </section>
      )}

      <section className="bg-neutral-0 py-16" aria-labelledby="reviews-heading">
        <Container>
          <h2 id="reviews-heading" className="font-serif text-heading-2">
            What our customers have to say about us
          </h2>
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {reviews.map((review) => (
              <li key={review.quote} className="border border-neutral-200 p-6">
                <h3 className="font-serif text-heading-4">“{review.quote}”</h3>
                <p className="mt-3 text-body-s text-neutral-500">{review.name}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="py-16" aria-labelledby="faq-heading">
        <Container className="max-w-3xl">
          <h2 id="faq-heading" className="font-serif text-heading-2">
            Frequently asked questions
          </h2>
          <div className="mt-8 divide-y divide-neutral-200 border-y border-neutral-200">
            {faqs.map((item) => (
              <details key={item.question} className="py-4">
                <summary className="cursor-pointer font-serif text-heading-4">{item.question}</summary>
                <p className="mt-3 text-body-m text-neutral-500">{item.answer}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-t border-neutral-200 bg-neutral-0" aria-label="Shop newsletter">
        <Container className="max-w-xl py-16">
          <h2 id="home-newsletter-heading" className="font-serif text-heading-2">
            Subscribe to our newsletter
          </h2>
          <div className="mt-6">
            <NewsletterForm id="home-newsletter-email" />
          </div>
        </Container>
      </section>
    </>
  );
}

function TrustIcon({ name }: { name: (typeof trust)[number]["icon"] }) {
  const common = "h-6 w-6 shrink-0";
  if (name === "van") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={common}>
        <path d="M3 7h11v8H3zM14 10h4l3 3v2h-7z" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="7" cy="17" r="1.4" fill="currentColor" />
        <circle cx="17" cy="17" r="1.4" fill="currentColor" />
      </svg>
    );
  }
  if (name === "return") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={common}>
        <path d="M7 7h8a4 4 0 0 1 0 8H8" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8 12 5 15l3 3" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  if (name === "shield") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={common}>
        <path d="M12 3 5 6v6c0 4 3 6.5 7 8 4-1.5 7-4 7-8V6z" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={common}>
      <circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
    </svg>
  );
}

function ProductGroup({ category, products }: { category: string; products: ShopProduct[] }) {
  const headingId = `category-${category.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;
  return (
    <section className="py-16" aria-labelledby={headingId}>
      <Container>
        <div className="flex items-center justify-between gap-4">
          <h2 id={headingId} className="text-3xl font-medium text-neutral-950 md:text-4xl">
            {category}
          </h2>
          <div className="flex gap-2">
            <span className="inline-flex h-10 w-10 items-center justify-center border border-neutral-200 text-lg" aria-hidden="true">‹</span>
            <Link href={categoryHref(category)} aria-label={`Next ${category}`} className="inline-flex h-10 w-10 items-center justify-center border border-neutral-200 text-lg text-neutral-950 no-underline">
              ›
            </Link>
          </div>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
          {products.map((product) => (
            <li key={product.sku}>
              <ProductCard product={toCard(product)} />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
