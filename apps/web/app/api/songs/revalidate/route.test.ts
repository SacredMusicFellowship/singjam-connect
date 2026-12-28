import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextResponse } from "next/server";

const { requireRole, refreshCatalogue, refreshSongPages } = vi.hoisted(() => ({ requireRole: vi.fn(), refreshCatalogue: vi.fn(), refreshSongPages: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRole }));
vi.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: () => "admin-client" }));
vi.mock("@/lib/refreshCatalogue", () => ({ refreshCatalogue, refreshSongPages }));

import { POST } from "./route";

const post = (body?: object, headers: Record<string, string> = {}) =>
  POST(new Request("https://singjam.org/api/songs/revalidate", { method: "POST", headers, body: body && JSON.stringify(body) }));
const forbidden = { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("ENRICH_SECRET", "s3cret");
  refreshCatalogue.mockResolvedValue({ changes: 1, songs: 1, lists: true, everything: false });
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/songs/revalidate", () => {
  it("lets only admins and song editors refresh after a save", async () => {
    requireRole.mockResolvedValue(forbidden);
    expect((await post()).status).toBe(403);
    expect(requireRole).toHaveBeenCalledWith("admin", "song_editor");
    expect(refreshCatalogue).not.toHaveBeenCalled();
  });

  it("refreshes what changed since the last run", async () => {
    requireRole.mockResolvedValue({ ok: true });
    const res = await post();
    expect(await res.json()).toEqual({ ok: true, changes: 1, songs: 1, lists: true, everything: false });
    expect(refreshCatalogue).toHaveBeenCalledWith("admin-client", { everything: false });
  });

  it("lets only admins refresh everything", async () => {
    requireRole.mockResolvedValue({ ok: true });
    await post({ everything: true });
    expect(requireRole).toHaveBeenCalledWith("admin");
    expect(refreshCatalogue).toHaveBeenCalledWith("admin-client", { everything: true });
  });

  it("takes the server's secret in place of a sign-in", async () => {
    expect((await post({}, { "x-enrich-secret": "s3cret" })).status).toBe(200);
    expect((await post({ songIds: ["a"] }, { "x-enrich-secret": "s3cret" })).status).toBe(200);
    expect(requireRole).not.toHaveBeenCalled();
    expect(refreshCatalogue).toHaveBeenCalledTimes(1);
    expect(refreshSongPages).toHaveBeenCalledWith("admin-client", ["a"]);
  });

  it.each([["a wrong secret", "s3cret", "nope"], ["an empty secret when none is set", "", ""]])("refuses %s", async (_, set, sent) => {
    vi.stubEnv("ENRICH_SECRET", set);
    requireRole.mockResolvedValue(forbidden);
    expect((await post({}, { "x-enrich-secret": sent })).status).toBe(403);
  });

  it("reports a failed refresh, so the hourly job's log shows it", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    refreshCatalogue.mockRejectedValue(new Error("timeout"));
    expect((await post({}, { "x-enrich-secret": "s3cret" })).status).toBe(500);
  });
});
