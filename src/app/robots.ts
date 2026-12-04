import type { MetadataRoute } from "next";

import { publicEnv } from "@/lib/env";
import { absoluteUrl } from "@/lib/shop/product-view";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/checkout", "/cart"],
    },
    sitemap: absoluteUrl(publicEnv.NEXT_PUBLIC_SITE_URL, "/sitemap.xml"),
  };
}
