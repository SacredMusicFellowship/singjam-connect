import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/stripe";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/song-editor", "/mcp"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
