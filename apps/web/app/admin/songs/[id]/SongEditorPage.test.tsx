import { beforeEach, describe, expect, it, vi } from "vitest";

const failing = vi.hoisted(() => ({ table: null as string | null }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NOT_FOUND"); }, redirect: () => { throw new Error("REDIRECT"); } }));
vi.mock("./SongEditor", () => ({ default: () => null }));
vi.mock("@/lib/resolveSongId", () => ({ resolveSongId: async (_db: unknown, id: string) => id }));
vi.mock("@/lib/supabase/cached", () => ({
  getServerSupabase: async () => ({
    from(table: string) {
      const answer = () => (table === failing.table ? { data: null, error: new Error(`${table} timed out`) } : { data: [], error: null });
      const q: any = {
        select: () => q, order: () => q, eq: () => q, limit: async () => answer(), range: async () => answer(),
        single: async () => ({ data: { id: "s1", slug: "s1" }, error: null }),
      };
      return q;
    },
  }),
}));

import SongEditorPage from "./SongEditorPage";

const open = () => SongEditorPage({ id: "s1", basePath: "/song-editor/songs", isAdmin: false });

beforeEach(() => { failing.table = null; });

describe("the song editor's page", () => {
  it("opens when every list loads", async () => {
    await expect(open()).resolves.toBeTruthy();
  });

  // With no artists in the form, saving would clear the artist shown under the song's title.
  it.each(["people", "artists", "productions"])("doesn't open without the %s list", async (table) => {
    failing.table = table;
    await expect(open()).rejects.toThrow(`${table} timed out`);
  });
});
