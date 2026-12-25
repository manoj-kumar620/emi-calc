import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

// Only public pages belong here; the app itself sits behind login.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
