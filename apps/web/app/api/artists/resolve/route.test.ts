import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockRequireRole, mockResolveArtist } = vi.hoisted(() => ({ mockRequireRole: vi.fn(), mockResolveArtist: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRole: mockRequireRole }));
vi.mock("@/lib/songLookup", () => ({ resolveArtist: mockResolveArtist }));
vi.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: () => ({}) }));

import { POST } from "./route";

const call = (body: unknown) => POST(new Request("http://localhost/api/artists/resolve", { method: "POST", body: JSON.stringify(body) }));

describe("POST /api/artists/resolve", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireRole.mockResolvedValue({ ok: true, user: { id: "editor" } });
  });

  it("returns how the typed name should be stored", async () => {
    mockResolveArtist.mockResolvedValue({ id: null, name: "Mara Quill" });
    const res = await call({ name: " mara quill " });
    expect(mockResolveArtist).toHaveBeenCalledWith(expect.anything(), "mara quill");
    expect(await res.json()).toEqual({ id: null, name: "Mara Quill" });
  });

  it("needs a name", async () => {
    expect((await call({ name: " " })).status).toBe(400);
  });

  it("only serves admins and song editors", async () => {
    const { NextResponse } = await import("next/server");
    mockRequireRole.mockResolvedValue({ ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) });
    expect((await call({ name: "Mara Quill" })).status).toBe(403);
    expect(mockRequireRole).toHaveBeenCalledWith("admin", "song_editor");
  });
});
