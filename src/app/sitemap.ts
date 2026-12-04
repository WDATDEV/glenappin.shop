import type { MetadataRoute } from "next";

import { publicEnv } from "@/lib/env";
import { absoluteUrl } from "@/lib/shop/product-view";
import { loadSitemapEntries } from "@/lib/shop/sitemap-data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = publicEnv.NEXT_PUBLIC_SITE_URL;
  const entries = await loadSitemapEntries();
  return entries.map((entry) => ({
    url: absoluteUrl(origin, entry.path),
    lastModified: entry.lastModified,
  }));
}
