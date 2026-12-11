import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GET } from "./route";

const GUIDE_PATH = path.join(process.cwd(), "../../docs/adding-songs-via-supabase.md");

describe("GET /assistants/adding-songs.md", () => {
  it("serves the docs/ guide as Markdown, kept out of search results", async () => {
    const res = GET();
    expect(res.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    const body = await res.text();
    expect(body).toBe(fs.readFileSync(GUIDE_PATH, "utf8"));
    expect(body).toMatch(/^# Adding a song to SingJam through Supabase/);
  });
});
