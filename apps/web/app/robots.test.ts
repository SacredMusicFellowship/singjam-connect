import { describe, expect, it } from "vitest";
import robots from "./robots";

describe("robots", () => {
  it("lets general crawlers in but slows them down, and keeps the private paths out", () => {
    const { rules } = robots();
    const general = (rules as Array<{ userAgent: string | string[] }>).find((r) => r.userAgent === "*");
    expect(general).toMatchObject({
      allow: "/",
      disallow: ["/api/", "/admin", "/song-editor", "/mcp"],
      crawlDelay: 5,
    });
  });

  it("disallows scraper bots entirely", () => {
    const { rules } = robots();
    const scrapers = (rules as Array<{ userAgent: string | string[]; disallow?: string | string[] }>).find(
      (r) => Array.isArray(r.userAgent) && r.userAgent.includes("AhrefsBot")
    );
    expect(scrapers?.disallow).toBe("/");
  });
});
