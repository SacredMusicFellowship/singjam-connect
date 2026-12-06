import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockFirstLines } = vi.hoisted(() => ({ mockFirstLines: vi.fn() }));
vi.mock("@/lib/triggerSongEnrichment", () => ({ triggerFirstLineSearches: mockFirstLines }));
vi.mock("@/lib/resend", () => ({}));

import { addSongsToSet, updateSetSong } from "./writeTools";

function chain(result: unknown) {
  const c: any = {};
  for (const m of ["select", "eq", "in", "order", "limit", "upsert", "update"]) c[m] = vi.fn(() => c);
  c.maybeSingle = vi.fn().mockResolvedValue(result);
  c.then = (resolve: (v: unknown) => unknown) => resolve(result);
  return c;
}

const SET = { id: "set-1", short_code: "abc", name: "Friday", owner_user_id: "owner-1" };

function clients(insertedIds: string[]) {
  const admin = {
    from: vi.fn((table: string) => {
      if (table === "sets") return chain({ data: SET, error: null });
      if (table === "set_collaborators") return chain({ data: null, error: null });
      const c = chain({ data: insertedIds.map((song_id) => ({ song_id })), error: null });
      c.maybeSingle = vi.fn().mockResolvedValue({ data: { position: 4 }, error: null });
      return c;
    }),
  };
  const db = { from: vi.fn(() => chain({ data: [{ id: "s1", title: "Jolene" }, { id: "s2", title: "Wayfaring Stranger" }], error: null })) };
  return { admin, db };
}

describe("addSongsToSet", () => {
  beforeEach(() => mockFirstLines.mockReset());

  it("starts the first-line search only for songs it actually added, as the site does", async () => {
    const { admin, db } = clients(["s1"]);
    const result: any = await addSongsToSet(db as any, admin as any, "owner-1", "set-1", ["s1", "s2", "missing"], "https://singjam.org");
    expect(result.added.map((s: { song_id: string }) => s.song_id)).toEqual(["s1"]);
    expect(result.already_in_set.map((s: { song_id: string }) => s.song_id)).toEqual(["s2"]);
    expect(mockFirstLines).toHaveBeenCalledWith(admin, ["s1"]);
  });

  it("starts no search when the member can't add to the set", async () => {
    const { admin, db } = clients(["s1"]);
    const result: any = await addSongsToSet(db as any, admin as any, "stranger", "set-1", ["s1"], "https://singjam.org");
    expect(result.error).toBeTruthy();
    expect(mockFirstLines).not.toHaveBeenCalled();
  });
});

describe("updateSetSong", () => {
  function setAdmin(role: string | null, updated: unknown) {
    const update = vi.fn();
    const admin = {
      from: vi.fn((table: string) => {
        if (table === "sets") return chain({ data: SET, error: null });
        if (table === "set_collaborators") return chain({ data: role ? { role } : null, error: null });
        const c = chain({ data: updated, error: null });
        c.update = update.mockReturnValue(c);
        return c;
      }),
    };
    return { admin, update };
  }

  it("saves only the fields given, as the set's columns", async () => {
    const { admin, update } = setAdmin(null, { song_id: "s1", key_note: "Bb", notes: null, played: true, songs: { title: "Jolene" } });
    const result: any = await updateSetSong(admin as any, "owner-1", "set-1", "s1", { played: true, key: "Bb" });
    expect(update).toHaveBeenCalledWith({ played: true, key_note: "Bb" });
    expect(result).toMatchObject({ title: "Jolene", key: "Bb", played: true });
  });

  it("trims notes and clears a blank one", async () => {
    const { admin, update } = setAdmin("co-owner", { song_id: "s1", key_note: null, notes: null, played: false, songs: null });
    await updateSetSong(admin as any, "co-1", "set-1", "s1", { notes: "   " });
    expect(update).toHaveBeenCalledWith({ notes: null });
  });

  it("refuses editors and viewers, as the site does", async () => {
    for (const role of ["editor", "viewer"]) {
      const { admin, update } = setAdmin(role, null);
      const result: any = await updateSetSong(admin as any, "guest-1", "set-1", "s1", { played: true });
      expect(result.error).toContain("owner and co-owners");
      expect(update).not.toHaveBeenCalled();
    }
  });

  it("refuses a key SingJam doesn't offer, an over-long note, or nothing to change, without touching the set", async () => {
    const { admin } = setAdmin(null, null);
    expect(((await updateSetSong(admin as any, "owner-1", "set-1", "s1", { key: "H" })) as any).error).toContain("isn't a key");
    expect(((await updateSetSong(admin as any, "owner-1", "set-1", "s1", { notes: "x".repeat(201) })) as any).error).toContain("at most");
    expect(((await updateSetSong(admin as any, "owner-1", "set-1", "s1", {})) as any).error).toBeTruthy();
    expect(admin.from).not.toHaveBeenCalled();
  });

  it("says so when the song isn't in the set", async () => {
    const { admin } = setAdmin(null, null);
    expect(((await updateSetSong(admin as any, "owner-1", "set-1", "nope", { played: true })) as any).error).toContain("isn't in the set");
  });
});
