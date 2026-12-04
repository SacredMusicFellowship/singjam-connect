import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockSearch, mockRecord, mockDecide } = vi.hoisted(() => ({ mockSearch: vi.fn(), mockRecord: vi.fn(), mockDecide: vi.fn() }));
vi.mock("@/lib/enrichmentSources", () => ({ searchFirstLine: mockSearch }));
vi.mock("@/lib/enrichmentDb", () => ({ recordEnrichmentUsage: mockRecord }));
vi.mock("@/lib/songEnrichment", () => ({ decideSong: mockDecide }));

import { searchFirstLineIfInSet, searchFirstLineOnce } from "./firstLineSearch";

type Row = Record<string, unknown>;

// A songs table of one song, and set_songs. An update only applies when the
// row still matches its .is() filters, like the claim in Postgres.
function fakeDb(song: Row, inSet = true) {
  const row = { id: "song-1", title: "Harbour Song", first_line: null, first_line_searched_at: null, enrichment_started_at: null, enrichment_finished_at: null,
    display_artist: null, song_composers: [{ people: { name: "Ada Writer" } }], song_lyricists: [], song_recording_artists: [], ...song };
  const updates: Row[] = [];
  const db = {
    from(table: string) {
      let patch: Row | null = null;
      const nulls: string[] = [];
      const q: any = {
        select: () => q,
        eq: () => q,
        limit: () => q,
        is: (col: string) => (nulls.push(col), q),
        update: (p: Row) => ((patch = p), q),
        maybeSingle: async () => {
          if (table === "set_songs") return { data: inSet ? { id: "ss-1" } : null };
          if (!patch) return { data: row };
          if (nulls.some((c) => row[c as keyof typeof row] !== null)) return { data: null };
          Object.assign(row, patch);
          updates.push(patch);
          return { data: { id: row.id } };
        },
        then: (resolve: (v: unknown) => void) => {
          if (patch && !nulls.some((c) => row[c as keyof typeof row] !== null)) {
            Object.assign(row, patch);
            updates.push(patch);
          }
          resolve({ error: null });
        },
      };
      return q;
    },
  };
  return { db: db as any, row, updates };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockDecide.mockResolvedValue({ decision: {}, usage: [], checks: [] });
});

const recording = { song_recording_artists: [{ position: 0, artists: { name: "The Fakes" } }] };

describe("searchFirstLineOnce", () => {
  it("searches once, saves the line it finds and records the spend", async () => {
    mockSearch.mockResolvedValue({ first_line: "Down by the harbour the lanterns burn low", url: "https://example.org/harbour" });
    const { db, row } = fakeDb({});

    expect(await searchFirstLineOnce(db, "song-1")).toBe("found");

    expect(mockSearch).toHaveBeenCalledWith(expect.objectContaining({ title: "Harbour Song", artist: null, writers: ["Ada Writer"] }), expect.any(Array));
    expect(row.first_line).toBe("Down by the harbour the lanterns burn low");
    expect(row.first_line_searched_at).toEqual(expect.any(String));
    expect(mockRecord).toHaveBeenCalledWith(db, "song-1", "first_line", expect.any(Array), [{ name: "Web search", ok: true }]);
  });

  it("marks the song searched even when nothing is found, so it's never searched again", async () => {
    mockSearch.mockResolvedValue(null);
    const { db, row } = fakeDb({});

    expect(await searchFirstLineOnce(db, "song-1")).toBe("not found");
    expect(row.first_line_searched_at).toEqual(expect.any(String));
    expect(await searchFirstLineOnce(db, "song-1")).toBe("skipped");
    expect(mockSearch).toHaveBeenCalledTimes(1);
  });

  it("decides a recording's first line as the fill does, from the models and LRCLIB, paying for no web search", async () => {
    const usage = [{ model: "claude-opus-5-5", input: 10, output: 5 }];
    const checks = [{ name: "GPT", ok: true }, { name: "Claude", ok: true }, { name: "LRCLIB", ok: true }];
    mockDecide.mockResolvedValue({ decision: { first_line: "Down by the harbour the lanterns burn low" }, usage, checks });
    const { db, row } = fakeDb(recording);

    expect(await searchFirstLineOnce(db, "song-1")).toBe("found");

    expect(mockDecide).toHaveBeenCalledWith(expect.objectContaining({ title: "Harbour Song", artist: "The Fakes", wanted: ["first_line"] }), { linksTune: false });
    expect(row.first_line).toBe("Down by the harbour the lanterns burn low");
    expect(mockSearch).not.toHaveBeenCalled();
    expect(mockRecord).toHaveBeenCalledWith(db, "song-1", "first_line", usage, checks);
  });

  it("never pays for a web search for a known recording, where Claude won't look up the lyrics", async () => {
    const { db, row } = fakeDb(recording);

    expect(await searchFirstLineOnce(db, "song-1")).toBe("not found");

    expect(mockSearch).not.toHaveBeenCalled();
    expect(row.first_line_searched_at).toEqual(expect.any(String));
  });

  it("still searches the web for a recording of a traditional song", async () => {
    mockSearch.mockResolvedValue({ first_line: "Down by the harbour the lanterns burn low", url: "https://example.org/harbour" });
    mockDecide.mockResolvedValue({ decision: {}, usage: [], checks: [{ name: "LRCLIB", ok: false }] });
    const { db } = fakeDb({ ...recording, song_composers: [{ people: { name: "Traditional" } }] });

    expect(await searchFirstLineOnce(db, "song-1")).toBe("found");
    expect(mockRecord).toHaveBeenCalledWith(db, "song-1", "first_line", expect.any(Array), [{ name: "LRCLIB", ok: false }, { name: "Web search", ok: true }]);
  });

  it("skips a song that has a first line or was searched before", async () => {
    expect(await searchFirstLineOnce(fakeDb({ first_line: "Already here" }).db, "song-1")).toBe("skipped");
    expect(await searchFirstLineOnce(fakeDb({ first_line_searched_at: "2026-11-01T00:00:00Z" }).db, "song-1")).toBe("skipped");
    expect(mockSearch).not.toHaveBeenCalled();
  });

  it("leaves a song whose fill is still running to the fill", async () => {
    const { db } = fakeDb({ enrichment_started_at: new Date(Date.now() - 60_000).toISOString() });
    expect(await searchFirstLineOnce(db, "song-1")).toBe("skipped");
    expect(mockSearch).not.toHaveBeenCalled();
  });

  it("searches a song whose fill started long ago and never finished", async () => {
    mockSearch.mockResolvedValue(null);
    const { db } = fakeDb({ enrichment_started_at: new Date(Date.now() - 60 * 60_000).toISOString() });
    expect(await searchFirstLineOnce(db, "song-1")).toBe("not found");
  });
});

describe("searchFirstLineIfInSet", () => {
  it("searches only a song that is in a set", async () => {
    mockSearch.mockResolvedValue(null);
    expect(await searchFirstLineIfInSet(fakeDb({}, false).db, "song-1")).toBe("skipped");
    expect(await searchFirstLineIfInSet(fakeDb({}, true).db, "song-1")).toBe("not found");
    expect(mockSearch).toHaveBeenCalledTimes(1);
  });
});
