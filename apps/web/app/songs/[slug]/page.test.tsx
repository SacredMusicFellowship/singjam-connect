import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const { state, limit } = vi.hoisted(() => ({
  state: { song: null as Record<string, unknown> | null, id: "song-1" as string | null, reads: [] as string[], memo: new Map<string, unknown>() },
  limit: vi.fn(),
}));

// React only remembers a cache() call while a server page renders, so stand in for that here.
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  cache: (load: (slug: string) => unknown) => (slug: string) => {
    if (!state.memo.has(slug)) state.memo.set(slug, load(slug));
    return state.memo.get(slug);
  },
}));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NOT_FOUND"); } }));
vi.mock("@/components/SongPageContent", () => ({
  default: ({ initial }: { initial: { song: { title: string } } | null }) => <p>{initial ? initial.song.title : "Left to the browser"}</p>,
}));
vi.mock("@/lib/supabase/anon", () => ({ supabaseAnon: () => { const q: any = { from: () => q, select: () => q, not: () => q, order: () => q, limit }; return q; } }));
vi.mock("@/lib/supabase/catalogue", () => ({
  songTag: (id: string) => `song:${id}`,
  supabaseCatalogue: () => {
    const q: any = {
      from: (table: string) => { state.reads.push(table); return q; }, select: () => q, eq: () => q, maybeSingle: async () => ({ data: state.song, error: null }),
      rpc: async (name: string) => { state.reads.push(name); return { data: name === "resolve_song_slug" ? state.id : null, error: null }; },
    };
    return q;
  },
}));

import SongPage, { generateMetadata, generateStaticParams } from "./page";

const params = Promise.resolve({ slug: "harbor-lights" });
const song = {
  id: "song-1", slug: "harbor-lights", title: "Harbor Lights", display_artist: "The Lanterns", byline: "The Lanterns", first_line: "When the boats come in",
  song_composers: [], song_lyricists: [], song_recording_artists: [], song_alternate_titles: [], song_tags: [], song_productions: [], song_sources: [],
};
const page = async () => renderToStaticMarkup(await SongPage({ params }));

beforeEach(() => {
  limit.mockReset();
  Object.assign(state, { song, id: "song-1", reads: [] });
  state.memo.clear();
});

describe("a song's page", () => {
  it("reads its song once for the title and the page together", async () => {
    await Promise.all([generateMetadata({ params }), page()]);
    expect(state.reads.sort()).toEqual(["resolve_song_slug", "song_melodies", "songs"]);
  });

  it("shows the song in the served page", async () => {
    expect(await page()).toContain("<p>Harbor Lights</p>");
  });

  it("describes a song by its recording artist, with its first line", async () => {
    expect(await generateMetadata({ params })).toMatchObject({
      title: "Harbor Lights | The Lanterns",
      description: '“Harbor Lights” by The Lanterns. Starts with: “When the boats come in”. Add it to your repertoire and find musicians to jam with on SingJam.',
      alternates: { canonical: "/songs/harbor-lights" },
    });
  });

  it("describes a song by its writers when that's how it is known", async () => {
    state.song = { ...song, byline: "Orla Fenwick", first_line: null };
    const { title, description } = await generateMetadata({ params });
    expect(title).toBe("Harbor Lights | Orla Fenwick");
    expect(description).toMatch(/^“Harbor Lights” \(Orla Fenwick\)\. Add it/);
  });

  it("keeps the title of a song still filling itself in, and leaves the rest to the browser", async () => {
    state.song = { ...song, enrichment_started_at: new Date().toISOString(), enrichment_finished_at: null };
    expect((await generateMetadata({ params })).title).toBe("Harbor Lights | The Lanterns");
    expect(await page()).toBe("<p>Left to the browser</p>");
  });

  it("is a 404 when no song has the address, or it was deleted", async () => {
    state.song = null;
    expect(await generateMetadata({ params })).toEqual({ title: "Song not found" });
    await expect(page()).rejects.toThrow("NOT_FOUND");
    state.memo.clear();
    state.id = null;
    await expect(page()).rejects.toThrow("NOT_FOUND");
  });
});

describe("the song pages built ahead", () => {
  const failed = { data: null, error: new Error("timeout") };
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("waits a moment and tries again after a failed read", async () => {
    limit.mockResolvedValueOnce(failed).mockResolvedValueOnce({ data: [{ slug: "jolene" }], error: null });
    const built = generateStaticParams();
    await vi.advanceTimersByTimeAsync(2900);
    expect(limit).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(100);
    expect(await built).toEqual([{ slug: "jolene" }]);
  });

  it("fails the build when every try fails", async () => {
    limit.mockResolvedValue(failed);
    const built = expect(generateStaticParams()).rejects.toThrow("timeout");
    await vi.runAllTimersAsync();
    await built;
    expect(limit).toHaveBeenCalledTimes(3);
  });
});
