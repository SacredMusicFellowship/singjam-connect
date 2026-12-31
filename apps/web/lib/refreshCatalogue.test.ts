import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { revalidateTag, revalidatePath } = vi.hoisted(() => ({ revalidateTag: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("next/cache", () => ({ revalidateTag, revalidatePath }));

import { refreshCatalogue, refreshSongPages } from "./refreshCatalogue";

type Change = { id: number; changed_at: string; song_ids: string[] | null; song_pages_only: boolean; refreshed_at: string | null; refreshed_build: string | null };
type Song = { id: string; slug: string | null; text_id: string | null; tune_id: string | null };

const change = (id: number, song_ids: string[] | null, song_pages_only = false): Change => ({ id, changed_at: new Date(Date.now() - 60 * 60_000).toISOString(), song_ids, song_pages_only, refreshed_at: null, refreshed_build: null });
const song = (id: string, text_id: string | null = null, tune_id: string | null = null): Song => ({ id, slug: `slug-${id}`, text_id, tune_id });

// The two tables a refresh uses, held in memory. `failing` makes reads of songs fail.
function fakeDb(changes: Change[], songs: Song[], { failing = false } = {}) {
  const tables: Record<string, any[]> = { catalogue_changes: changes, songs };
  return {
    from(table: string) {
      let rows = tables[table];
      let values: object | null = null;
      const q: any = {
        select: () => q,
        order: () => q,
        update: (v: object) => { values = v; return q; },
        is: (col: string, v: unknown) => { rows = rows.filter((r) => r[col] === v); return q; },
        or: (filter: string) => {
          const [, since, build] = filter.match(/^refreshed_at\.is\.null,and\(changed_at\.gte\."(.+)",refreshed_build\.neq\."(.+)"\)$/)!;
          rows = rows.filter((r) => r.refreshed_at === null || (r.changed_at >= since && r.refreshed_build !== null && r.refreshed_build !== build));
          return q;
        },
        in: (col: string, list: unknown[]) => { rows = rows.filter((r) => list.includes(r[col])); return q; },
        range: async (from: number, to: number) =>
          table === "songs" && failing ? { data: null, error: new Error("timeout") } : { data: rows.slice(from, to + 1), error: null },
        then: (done: (r: { error: null }) => void) => { for (const r of rows) Object.assign(r, values); done({ error: null }); },
      };
      return q;
    },
  } as any;
}

const tags = () => revalidateTag.mock.calls.map(([t]) => t).sort();
const paths = () => revalidatePath.mock.calls.map(([p]) => p).sort();

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

beforeEach(() => { vi.clearAllMocks(); vi.stubEnv("BUILD_STARTED_AT", ago(24 * 60)); });
afterEach(() => vi.unstubAllEnvs());

describe("refreshCatalogue", () => {
  it("does nothing when nothing changed", async () => {
    const done = { ...change(1, ["a"]), refreshed_at: "2026-12-28T00:00:00Z" };
    expect(await refreshCatalogue(fakeDb([done], [song("a")]))).toEqual({ changes: 0, songs: 0, lists: false, everything: false });
    expect(tags()).toEqual([]);
  });

  it("refreshes a changed song's page and the lists, and marks the change as handled", async () => {
    const changes = [change(1, ["a"]), change(2, ["a"])];
    expect(await refreshCatalogue(fakeDb(changes, [song("a"), song("b")]))).toEqual({ changes: 2, songs: 1, lists: true, everything: false });
    expect(tags()).toEqual(["catalogue-lists", "song:a"]);
    expect(paths()).toEqual(["/songs/slug-a"]);
    expect(changes.every((c) => c.refreshed_at)).toBe(true);
  });

  it("refreshes only the song's page for a new YouTube link", async () => {
    await refreshCatalogue(fakeDb([change(1, ["a"], true)], [song("a", "t1"), song("b", "t1")]));
    expect(tags()).toEqual(["song:a"]);
  });

  it("also refreshes the songs that share the changed song's text or tune", async () => {
    await refreshCatalogue(fakeDb([change(1, ["a"])], [song("a", "t1", "u1"), song("b", "t1"), song("c", null, "u1"), song("d", "t2")]));
    expect(tags()).toEqual(["catalogue-lists", "song:a", "song:b", "song:c"]);
  });

  it("refreshes only the lists for a change that reaches no song", async () => {
    await refreshCatalogue(fakeDb([change(1, [])], [song("a")]));
    expect(tags()).toEqual(["catalogue-lists"]);
  });

  it("refreshes a deleted song's page, which has no slug to look up any more", async () => {
    await refreshCatalogue(fakeDb([change(1, ["gone"])], []));
    expect(tags()).toEqual(["catalogue-lists", "song:gone"]);
    expect(paths()).toEqual([]);
  });

  it("refreshes everything after a batch, or when more songs changed than are worth listing", async () => {
    await refreshCatalogue(fakeDb([change(1, null)], []));
    expect(tags()).toEqual(["catalogue"]);
    vi.clearAllMocks();
    const many = Array.from({ length: 201 }, (_, i) => `s${i}`);
    expect(await refreshCatalogue(fakeDb([change(1, many)], []))).toMatchObject({ everything: true });
    expect(tags()).toEqual(["catalogue"]);
  });

  it("refreshes everything when asked, even with nothing in the log", async () => {
    expect(await refreshCatalogue(fakeDb([], []), { everything: true })).toMatchObject({ changes: 0, everything: true });
    expect(tags()).toEqual(["catalogue"]);
  });

  it("leaves a failed run's changes for the next one", async () => {
    const changes = [change(1, ["a"])];
    await expect(refreshCatalogue(fakeDb(changes, [song("a")], { failing: true }))).rejects.toThrow("timeout");
    expect(changes[0].refreshed_at).toBeNull();
    await refreshCatalogue(fakeDb(changes, [song("a")]));
    expect(changes[0].refreshed_at).not.toBeNull();
    expect(tags()).toEqual(["catalogue-lists", "song:a"]);
  });

  it("refreshes a change once, however recent", async () => {
    const changes = [{ ...change(1, ["a"]), changed_at: ago(0) }];
    await refreshCatalogue(fakeDb(changes, [song("a")]));
    expect(tags()).toEqual(["catalogue-lists", "song:a"]);

    vi.clearAllMocks();
    expect(await refreshCatalogue(fakeDb(changes, [song("a")]))).toMatchObject({ changes: 0 });
    expect(tags()).toEqual([]);
  });

  it("refreshes a change made during a deploy's build once more when that deploy is live", async () => {
    const changes = [change(1, ["a"]), { ...change(2, ["b"]), changed_at: ago(180) }];
    const db = () => fakeDb(changes, [song("a"), song("b")]);
    await refreshCatalogue(db());

    vi.clearAllMocks();
    vi.stubEnv("BUILD_STARTED_AT", ago(70));
    expect(await refreshCatalogue(db())).toMatchObject({ changes: 1 });
    expect(tags()).toEqual(["catalogue-lists", "song:a"]);

    vi.clearAllMocks();
    expect(await refreshCatalogue(db())).toMatchObject({ changes: 0 });
  });

  it("counts a load that began 10 minutes before the build as made during it", async () => {
    const changes = [{ ...change(1, ["a"]), changed_at: ago(80) }];
    await refreshCatalogue(fakeDb(changes, [song("a")]));
    vi.stubEnv("BUILD_STARTED_AT", ago(70));
    expect(await refreshCatalogue(fakeDb(changes, [song("a")]))).toMatchObject({ changes: 1 });
  });

  it("handles more changes than fit in one request", async () => {
    const changes = Array.from({ length: 1201 }, (_, i) => change(i + 1, ["a"]));
    expect(await refreshCatalogue(fakeDb(changes, [song("a")]))).toMatchObject({ changes: 1201, songs: 1 });
    expect(changes.every((c) => c.refreshed_at)).toBe(true);
  });
});

describe("refreshSongPages", () => {
  it("refreshes the pages and leaves the log alone", async () => {
    const changes = [change(1, ["a"])];
    await refreshSongPages(fakeDb(changes, [song("a")]), ["a"]);
    expect(tags()).toEqual(["song:a"]);
    expect(paths()).toEqual(["/songs/slug-a"]);
    expect(changes[0].refreshed_at).toBeNull();
  });
});
