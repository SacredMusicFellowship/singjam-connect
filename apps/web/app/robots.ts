import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/stripe";

// SEO/data scraper bots that don't drive search traffic for us, so disallowing
// them entirely costs nothing while cutting load from the biggest non-search
// crawlers (ENG-281).
const SCRAPER_BOTS = ["AhrefsBot", "SemrushBot", "MJ12bot", "DotBot", "BLEXBot", "PetalBot"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin", "/song-editor", "/mcp"],
        crawlDelay: 5,
      },
      { userAgent: SCRAPER_BOTS, disallow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
