import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/client", () => ({ supabaseBrowser: () => ({}) }));

import type { BrowseSongRow } from "@singjam/core";
import { parseSongListQuery } from "@/lib/songListQuery";
import { clearedFilters, lastPage, pageFromSongs, restOfPage, type SongListSource } from "./useSongList";

const row = (n: number, o: Partial<BrowseSongRow> = {}) =>
  ({ song_id: `s${n}`, title: `Song ${String.fromCharCode(90 - n)}`, genres: n % 2 ? ["Folk"] : ["Gospel"], languages: [], themes: [], cultures: [], forms: [], occasions: [], communities: [], vibe: null, tonality: null, meter: null, year: null, ...o }) as BrowseSongRow;
const source: SongListSource = {
  kind: "genre", slug: "x", traditional: false, total: 15, songs: Array.from({ length: 15 }, (_, i) => row(i)), roles: {}, wordsOnly: [], facets: null, hierarchy: {},
};
const none = new Map<string, string>();
const ids = (search: string, known = none) => pageFromSongs(source, parseSongListQuery(search), known).songs.map((s) => s.song_id);

describe("pageFromSongs", () => {
  it("cuts the list into pages of the chosen size", () => {
    expect(ids("")).toHaveLength(15);
    expect(ids("?size=10&page=2")).toEqual(["s10", "s11", "s12", "s13", "s14"]);
  });

  it("filters, sorts and leaves out songs you know, counting what's left", () => {
    const page = pageFromSongs(source, parseSongListQuery("?genre=Folk&mine=hide&sort=title_asc"), new Map([["s1", "lead"]]));
    expect(page.total).toBe(6);
    expect(page.songs[0].song_id).toBe("s13");
    expect(page.facets.options.genres).toEqual([{ value: "Gospel", count: 8 }, { value: "Folk", count: 6 }]);
  });

  it("leaves the page's own songs as they were", () => {
    ids("?sort=title_asc");
    expect(source.songs[0].song_id).toBe("s0");
  });
});

describe("a songwriter's words sung to several melodies", () => {
  // Songs 0–3 are one text's melodies, so 15 songs show as 12.
  const songs = source.songs.map((r, i) => (i < 4 ? { ...r, card_identity: { text_slug: "a-text" } } : r)) as BrowseSongRow[];
  const page = (search: string) => pageFromSongs({ ...source, songs, wordsOnly: songs.map((s) => s.song_id) }, parseSongListQuery(search), none);

  it("count once, whatever the page size, and stay on one page", () => {
    expect(page("").total).toBe(12);
    expect(page("?size=10")).toMatchObject({ total: 12 });
    expect(page("?size=10").songs).toHaveLength(13);
    expect(page("?size=10&page=2").songs.map((s) => s.song_id)).toEqual(["s13", "s14"]);
  });
});

describe("restOfPage", () => {
  const cached = { songs: Array.from({ length: 20 }, (_, i) => row(i)) };
  const all = Array.from({ length: 45 }, (_, i) => `s${i}`);

  it("asks for the songs the cached page doesn't have, so none is skipped or repeated", () => {
    const { head, ids, ...part } = restOfPage(cached, [...all].reverse(), 20, 20);
    expect(head).toEqual([]);
    expect(new Set(ids)).toEqual(new Set(all.slice(20)));
    expect(part).toEqual({ offset: 0, limit: 20, total: 45 });
    expect(restOfPage(cached, all, 40, 20)).toMatchObject({ offset: 20, limit: 20 });
  });

  it("fills a page of 50 from the cached songs and then the rest", () => {
    const part = restOfPage(cached, all, 0, 50);
    expect(part.head).toHaveLength(20);
    expect(part).toMatchObject({ offset: 0, limit: 30, total: 45 });
  });

  it("goes past the end quietly", () => {
    expect(restOfPage(cached, all, 160, 20)).toMatchObject({ head: [], offset: 140, limit: 20, total: 45 });
  });
});

describe("pages that no longer exist", () => {
  it("go to the last one", () => {
    expect(lastPage(41, parseSongListQuery("?page=9"))).toBe(3);
    expect(lastPage(0, parseSongListQuery("?page=2"))).toBe(1);
  });
  it("clearing filters keeps the sort and starts at page 1", () => {
    expect(clearedFilters(parseSongListQuery("?genre=Folk&sort=title_desc&page=3"))).toEqual(parseSongListQuery("?sort=title_desc"));
  });
});
