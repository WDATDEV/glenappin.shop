export type SitePage = {
  title: string;
  description: string;
  paragraphs: string[];
};

const pages: Record<string, SitePage> = {
  "about-us": {
    title: "About us",
    description: "Glen Appin of Scotland Limited, the official retail store at glenappin.shop.",
    paragraphs: [
      "www.glenappin.shop is the official retail store of Glen Appin of Scotland Limited.",
      "The warehouse is shared with the wholesale business at glenappin.com. The shop sells Harris Tweed® bags, clothing, gifts, and accessories.",
      "You can reach the shop at 6-8 Bessemer Drive, East Kilbride G75 0QX, on +44 141 445 0095, or at sales@glenappin.shop.",
      "The shop is open Monday to Thursday, 8.30 to 4.30, and Friday, 8.30 to 3.30.",
    ],
  },
  "contact-us": {
    title: "Contact us",
    description: "Contact Glen Appin of Scotland in East Kilbride.",
    paragraphs: [
      "Email sales@glenappin.shop or call +44 141 445 0095.",
      "Glen Appin of Scotland Limited, 6-8 Bessemer Drive, East Kilbride G75 0QX.",
      "Hours: Monday to Thursday 8.30–4.30, Friday 8.30–3.30.",
    ],
  },
  "shipping-policy": {
    title: "Shipping policy",
    description: "UK delivery from Glen Appin, free over £15.",
    paragraphs: [
      "Orders are packed in East Kilbride and usually leave within 1–2 working days.",
      "UK delivery is free on orders over £15.",
      "The card payment taken at checkout is the product total from the CRM. Shipping is not included in that charge.",
    ],
  },
  "refund-and-return-policy": {
    title: "Refund and return policy",
    description: "30-day returns and refunds within 7 business days.",
    paragraphs: [
      "Unworn items can be returned within 30 days.",
      "Email sales@glenappin.shop before you post a return.",
      "Refunds are sent after the return is checked, usually within 7 business days.",
      "If an item arrives damaged or faulty, contact sales@glenappin.shop with your order number and photographs.",
    ],
  },
  "privacy-policy": {
    title: "Privacy policy",
    description: "How Glen Appin uses shopper details.",
    paragraphs: [
      "The shop uses your name, email, and delivery address to take an order through the CRM.",
      "Payment card details are entered with Stripe in the browser. The shop does not store the card number.",
      "For a copy of the details the CRM holds, email sales@glenappin.shop.",
    ],
  },
  "terms-conditions": {
    title: "Terms and conditions",
    description: "Terms for shopping at glenappin.shop.",
    paragraphs: [
      "This website is the retail store of Glen Appin of Scotland Limited.",
      "Product name, price, and stock shown on the site come from the CRM catalogue.",
      "A contract starts when the CRM reports that the payment has been recorded.",
    ],
  },
  "cookie-policy": {
    title: "Cookie policy",
    description: "Cookies used by the Glen Appin shop.",
    paragraphs: [
      "The shop stores the basket in your browser.",
      "A cookie remembers when you dismiss the delivery announcement.",
    ],
  },
  "payment-policy": {
    title: "Payment policy",
    description: "How card payments are taken.",
    paragraphs: [
      "Card payments are created by the CRM and confirmed with Stripe.",
      "The amount is the CRM quote for the products in the basket.",
      "Shipping is not included in that amount.",
      "A return to this website is not proof of payment. The order page shows the status the CRM reports.",
    ],
  },
  "legal-notice": {
    title: "Legal notice",
    description: "Glen Appin of Scotland Limited.",
    paragraphs: [
      "Glen Appin of Scotland Limited, 6-8 Bessemer Drive, East Kilbride G75 0QX.",
      "Email sales@glenappin.shop. Telephone +44 141 445 0095.",
    ],
  },
  disclaimer: {
    title: "Disclaimer",
    description: "Harris Tweed and product information.",
    paragraphs: [
      "Harris Tweed® is a registered trademark. Cloth described as Harris Tweed® is cloth certified under that mark.",
      "Colours on screen can differ from the cloth.",
    ],
  },
  warranty: {
    title: "Warranty",
    description: "Faulty goods from Glen Appin.",
    paragraphs: [
      "If an item arrives damaged or faulty, email sales@glenappin.shop with the order number.",
      "Your statutory rights are not affected.",
    ],
  },
  "frequently-asked-questions-faq": {
    title: "FAQs",
    description: "Delivery, returns, and Harris Tweed questions.",
    paragraphs: [
      "Harris Tweed® is cloth handwoven by islanders in the Outer Hebrides of Scotland.",
      "Light rain beads on the wool for a while. Dry a wet bag naturally, away from direct heat.",
      "UK orders usually leave within 1–2 working days. Delivery is free on UK orders over £15.",
      "Returns are accepted within 30 days. Refunds usually follow within 7 business days of the return being checked.",
    ],
  },
};

export function sitePage(slug: string): SitePage | null {
  return pages[slug] ?? null;
}

export function sitePageSlugs(): string[] {
  return Object.keys(pages);
}
