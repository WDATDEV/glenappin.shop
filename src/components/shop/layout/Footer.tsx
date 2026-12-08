import { Link } from "@/components/ui/Link";

const information = [
  { label: "Shipping Policy", href: "/shipping-policy" },
  { label: "Refund and Return Policy", href: "/refund-and-return-policy" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms-conditions" },
  { label: "Cookie Policy", href: "/cookie-policy" },
  { label: "Payment Policy", href: "/payment-policy" },
  { label: "Legal Notice", href: "/legal-notice" },
  { label: "Disclaimer", href: "/disclaimer" },
  { label: "Warranty", href: "/warranty" },
  { label: "Track a shipment", href: "/contact-us" },
] as const;

const contact = [
  { label: "Contact Us", href: "/contact-us" },
  { label: "About Us", href: "/about-us" },
  { label: "FAQs", href: "/frequently-asked-questions-faq" },
] as const;

export function Footer() {
  return (
    <footer className="mt-auto bg-[#292929] text-white" role="contentinfo">
      <div className="mx-auto w-full max-w-[1300px] px-5 py-12 lg:px-[70px]">
        <div className="flex flex-col gap-12 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-[284px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/wordmark.svg" alt="Glen Appin of Scotland" className="h-auto w-full max-w-[284px]" />
            <address className="mt-6 text-sm font-medium text-white not-italic">
              <p>
                <span className="font-normal text-[#FFFFFFB2]">Address:</span>
                <br />
                6-8 Bessemer Drive
                <br />
                East Kilbride
                <br />
                G75 0QX
                <br />
                United Kingdom
              </p>
              <p className="mt-4">
                <span className="font-normal text-[#FFFFFFB2]">Email: </span>
                <a className="hover:underline" href="mailto:sales@glenappin.shop">
                  sales@glenappin.shop
                </a>
              </p>
              <p className="mt-4">
                <span className="font-normal text-[#FFFFFFB2]">Phone: </span>
                <a className="hover:underline" href="tel:+441414450095">
                  +44 141 445 0095
                </a>
              </p>
              <p className="mt-4">
                Opening hours
                <br />
                Mon-Thu 8.30am-4.30pm
                <br />
                Friday&apos;s 8.30am-3.30pm
              </p>
            </address>
          </div>
          <div className="flex flex-col gap-10 sm:flex-row sm:gap-16">
            <nav aria-label="Information">
              <h2 className="text-base font-bold text-white uppercase">Information</h2>
              <ul className="mt-4 flex flex-col gap-2.5">
                {information.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-base font-normal text-white no-underline hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <section aria-label="Contact info">
              <h2 className="text-base font-bold text-white uppercase">Contact info</h2>
              <ul className="mt-4 flex flex-col gap-2.5">
                {contact.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-base font-normal text-white no-underline hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex items-center gap-4">
                <a href="https://www.facebook.com/glenappin/" aria-label="Facebook" target="_blank" rel="noreferrer" className="text-white">
                  <FacebookIcon />
                </a>
                <a href="https://www.instagram.com/glenappinofscotland/" aria-label="Instagram" target="_blank" rel="noreferrer" className="text-white">
                  <InstagramIcon />
                </a>
              </div>
            </section>
          </div>
        </div>
        <p className="mt-10 max-w-3xl text-sm leading-6 text-white">
          www.glenappin.shop is the official retail store of Glen Appin of Scotland Limited, a Scottish-based manufacturer and wholesaler. Our warehouse and offices are shared with our wholesale operations at glenappin.com.
        </p>
        <p className="mt-4 text-xs leading-5 text-white">Copyright © Glenappin of scotland | All Rights Reserved | CRN : SC045352 | VN : 259703045</p>
        <p className="mt-1 text-sm leading-5 text-white">
          Designed &amp; Developed by{" "}
          <a className="underline" href="https://wedoalltech.com" target="_blank" rel="noreferrer">
            wedoalltech.com
          </a>
        </p>
      </div>
    </footer>
  );
}

function FacebookIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6">
      <path
        d="M24 12C24 5.37 18.63 0 12 0S0 5.37 0 12c0 5.99 4.39 10.95 10.13 11.85v-8.39H7.08V12h3.05V9.36c0-3.01 1.79-4.67 4.53-4.67 1.31 0 2.69.23 2.69.23v2.95h-1.51c-1.49 0-1.96.93-1.96 1.88V12h3.33l-.53 3.47h-2.8v8.39C19.61 22.95 24 17.99 24 12Z"
        fill="currentColor"
      />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6">
      <path
        d="M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16Zm0 1.8c-3.15 0-3.52.01-4.76.07-2.18.1-3.2 1.13-3.3 3.3-.06 1.24-.07 1.61-.07 4.67s.01 3.43.07 4.67c.1 2.17 1.12 3.2 3.3 3.3 1.24.06 1.61.07 4.76.07s3.52-.01 4.76-.07c2.18-.1 3.2-1.13 3.3-3.3.06-1.24.07-1.61.07-4.67s-.01-3.43-.07-4.67c-.1-2.17-1.12-3.2-3.3-3.3-1.24-.06-1.61-.07-4.76-.07Zm0 3.07a4.97 4.97 0 1 1 0 9.94 4.97 4.97 0 0 1 0-9.94Zm0 1.8a3.17 3.17 0 1 0 0 6.34 3.17 3.17 0 0 0 0-6.34Zm6.32-2.07a1.16 1.16 0 1 1-2.32 0 1.16 1.16 0 0 1 2.32 0Z"
        fill="currentColor"
      />
    </svg>
  );
}
