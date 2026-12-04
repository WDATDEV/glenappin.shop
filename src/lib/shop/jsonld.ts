import { absoluteUrl } from "@/lib/shop/product-view";

export function siteJsonLd(origin: string, name: string): Record<string, unknown> {
  const url = absoluteUrl(origin, "/");
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", name, url },
      { "@type": "WebSite", name, url },
    ],
  };
}

export function breadcrumbJsonLd(
  origin: string,
  crumbs: { name: string; href: string }[],
): Record<string, unknown> {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(origin, crumb.href),
    })),
  };
}

export function graphJsonLd(nodes: Record<string, unknown>[]): Record<string, unknown> {
  return { "@context": "https://schema.org", "@graph": nodes };
}
