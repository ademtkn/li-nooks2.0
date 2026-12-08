import { CANONICAL_ORIGIN } from "@/i18n/config";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/deputy-dashboard", "/kid/home", "/kid/book/", "/kid/reader/"],
    },
    sitemap: `${CANONICAL_ORIGIN}/sitemap.xml`,
  };
}
