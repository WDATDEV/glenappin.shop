import type { MetadataRoute } from "next";

import { publicEnv } from "@/lib/env";
import { categoriesOf, categoryHref, shopCatalogue } from "@/lib/shop/catalogue";
import { absoluteUrl, productUrl } from "@/lib/shop/product-view";
import { sitePageSlugs } from "@/lib/shop/site-pages";
import { loadSitemapEntries } from "@/lib/shop/sitemap-data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = publicEnv.NEXT_PUBLIC_SITE_URL;
  const entries = await loadSitemapEntries();
  const urls = entries.map((entry) => ({
    url: absoluteUrl(origin, entry.path),
    lastModified: entry.lastModified,
  }));
  const catalogue = await shopCatalogue();
  for (const item of catalogue.items) {
    urls.push({ url: absoluteUrl(origin, productUrl(item)), lastModified: new Date() });
  }
  for (const category of categoriesOf(catalogue.items)) {
    urls.push({ url: absoluteUrl(origin, categoryHref(category)), lastModified: new Date() });
  }
  for (const slug of sitePageSlugs()) {
    urls.push({ url: absoluteUrl(origin, `/${slug}`), lastModified: new Date() });
  }
  return urls;
}
