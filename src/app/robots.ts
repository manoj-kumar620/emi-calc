import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Private, login-only screens: nothing useful for search engines to index.
        disallow: [
          "/api/",
          "/login",
          "/add-loan",
          "/analytics",
          "/comparison",
          "/credit-score",
          "/emi-schedule",
          "/foreclosure",
          "/loan/",
          "/notifications",
          "/part-payment",
          "/payment-history",
          "/settings",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
