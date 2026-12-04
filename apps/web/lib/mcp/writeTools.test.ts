import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockFirstLines } = vi.hoisted(() => ({ mockFirstLines: vi.fn() }));
vi.mock("@/lib/triggerSongEnrichment", () => ({ triggerFirstLineSearches: mockFirstLines }));
vi.mock("@/lib/resend", () => ({}));

import { addSongsToSet } from "./writeTools";

function chain(result: unknown) {
  const c: any = {};
  for (const m of ["select", "eq", "in", "order", "limit", "upsert"]) c[m] = vi.fn(() => c);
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
