import { Link } from "@/components/ui/Link";
import { NewsletterForm } from "@/components/shop/layout/NewsletterForm";

export type FooterColumn = {
  title: string;
  links: { label: string; href: string }[];
};

const defaultColumns: FooterColumn[] = [
  {
    title: "Shop",
    links: [
      { label: "Clothing", href: "/shop?category=Clothing" },
      { label: "Gifts", href: "/shop?category=Gifts" },
      { label: "Harris Tweed", href: "/collections" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Shipping", href: "/shipping" },
      { label: "Returns", href: "/returns" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Journal", href: "/journal" },
    ],
  },
];

export function Footer({
  columns,
  socialLinks,
  contactEmail,
  vatNumber,
}: {
  columns: FooterColumn[] | null;
  socialLinks: { label: string; url: string }[] | null;
  contactEmail: string | null;
  vatNumber: string | null;
}) {
  const footerColumns = columns && columns.length > 0 ? columns : defaultColumns;
  const email = contactEmail?.trim() || "hello@glenappin.shop";

  return (
    <footer className="mt-auto border-t border-neutral-200 bg-neutral-0" role="contentinfo">
      <div className="mx-auto grid w-full max-w-container gap-12 px-gutter py-16 md:grid-cols-2 lg:grid-cols-4">
        {footerColumns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="font-serif text-heading-4">{column.title}</h2>
            <ul className="mt-4 flex flex-col gap-2">
              {(column.links ?? []).map((link) => (
                <li key={`${column.title}-${link.href}-${link.label}`}>
                  <Link href={link.href} className="text-body-s text-neutral-500 no-underline hover:text-neutral-950">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <section aria-label="Footer newsletter">
          <h2 id="newsletter-heading" className="font-serif text-heading-4">
            Newsletter
          </h2>
          <p className="mt-4 text-body-s text-neutral-500">
            Notes on new Harris Tweed, mill visits, and the shop.
          </p>
          <div className="mt-4">
            <NewsletterForm />
          </div>
        </section>
      </div>
      <div className="border-t border-neutral-200">
        <div className="mx-auto flex w-full max-w-container flex-col gap-4 px-gutter py-6 text-body-s text-neutral-500 md:flex-row md:items-center md:justify-between">
          <p>Glen Appin of Scotland</p>
          <ul className="flex flex-wrap gap-4">
            <li>
              <a className="rounded-sm underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" href={`mailto:${email}`}>
                {email}
              </a>
            </li>
            {(socialLinks ?? []).map((link) => (
              <li key={link.url}>
                <a
                  className="rounded-sm underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  href={link.url}
                >
                  {link.label}
                </a>
              </li>
            ))}
            {vatNumber ? <li>VAT {vatNumber}</li> : null}
          </ul>
        </div>
      </div>
    </footer>
  );
}
