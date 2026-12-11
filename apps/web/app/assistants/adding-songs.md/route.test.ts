import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockRpc } = vi.hoisted(() => ({ mockRpc: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: vi.fn(() => ({ rpc: mockRpc })) }));

import { GET } from "./route";

describe("GET /assistants/adding-songs.md", () => {
  beforeEach(() => mockRpc.mockReset());

  it("serves the guide's database row as Markdown, kept out of search results", async () => {
    mockRpc.mockResolvedValue({ data: "# Adding a song\n\nBody", error: null });
    const res = await GET();
    expect(mockRpc).toHaveBeenCalledWith("assistant_guide", { p_slug: "adding-songs" });
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(await res.text()).toBe("# Adding a song\n\nBody");
  });

  it("says not found when there's no guide", async () => {
    mockRpc.mockResolvedValue({ data: null, error: null });
    expect((await GET()).status).toBe(404);
  });

  it("fails without leaking the error when the database can't be read", async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    const res = await GET();
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain("boom");
  });
});
