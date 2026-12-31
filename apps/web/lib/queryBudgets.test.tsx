import { readdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactElement } from "react";

// React only remembers a cache() call while a server page renders, so stand in for that here.
const memo = vi.hoisted(() => new Map<unknown, Map<string, unknown>>());
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  cache: (load: (...args: unknown[]) => unknown) => (...args: unknown[]) => {
    const calls = memo.get(load) ?? new Map<string, unknown>();
    memo.set(load, calls);
    const key = JSON.stringify(args);
    if (!calls.has(key)) calls.set(key, load(...args));
    return calls.get(key);
  },
}));

// The most database reads one build of each catalogue page may make, for a page with everything
// on it (more songs than one page of the list, scripture sources, a group credit). Over the limit?
// Look for a read that repeats or can join another before raising it.
const TAG_PAGE = 9;
const TAG_TRADITIONAL_PAGE = 12;
const BUDGETS: Record<string, { params?: Record<string, string>; reads: number }> = {
  "songs/[slug]": { params: { slug: "tidewater" }, reads: 3 },
  "people/[slug]": { params: { slug: "orla-fenwick" }, reads: 10 },
  "artists/[slug]": { params: { slug: "the-mooring" }, reads: 9 },
  "shows/[slug]": { params: { slug: "harbour-lights" }, reads: 8 },
  "texts/[slug]": { params: { slug: "lantern-hymn" }, reads: 9 },
  "tunes/[slug]": { params: { slug: "fernhollow" }, reads: 8 },
  "prayers/[slug]": { params: { slug: "evening-prayer" }, reads: 9 },
  "scripture/[book]": { params: { book: "psalms" }, reads: 10 },
  "scripture/[book]/[chapter]": { params: { book: "psalms", chapter: "23" }, reads: 10 },
  ...Object.fromEntries(["communities", "cultures", "forms", "genres", "languages", "modes", "occasions", "rhythms", "themes"].flatMap((kind) => [
    [`${kind}/[slug]`, { params: { slug: "folk" }, reads: TAG_PAGE }],
    [`${kind}/[slug]/traditional`, { params: { slug: "folk" }, reads: TAG_TRADITIONAL_PAGE }],
  ])),
  browse: { reads: 16 },
  people: { reads: 1 },
  artists: { reads: 1 },
  texts: { reads: 1 },
  tunes: { reads: 1 },
  prayers: { reads: 4 },
  scripture: { reads: 3 },
};

type Props = { params: Promise<Record<string, string>> };
type Page = { default: (props: Props) => unknown; generateMetadata?: (props: Props) => Promise<unknown> };
const app = join(__dirname, "../app");
const CATALOGUE = /^(artists|browse|communities|cultures|forms|genres|languages|modes|occasions|people|prayers|rhythms|scripture|shows|songs|texts|themes|tunes)(\/.*)?$/;
const routes = readdirSync(app, { recursive: true, encoding: "utf8" })
  .filter((f) => f.endsWith("/page.tsx")).map((f) => f.replace("/page.tsx", "")).filter((r) => CATALOGUE.test(r));

const ids = Array.from({ length: 25 }, (_, i) => `song-${String(i).padStart(2, "0")}`);
const song = (id: string) => ({
  id, song_id: id, slug: id, title: `Tidewater ${id}`, byline: "Orla Fenwick", display_artist: null, text_id: "text-1", tune_id: "tune-1", popularity: 1,
  genres: [], forms: [], occasions: [], communities: [], cultures: [], languages: [], themes: [], composers: [], productions: [], recording_artists: [], production_credits: [],
});
const passage = { corpus: "tanakh", book: "Psalms", chapter_start: 23, verse_start: null, chapter_end: null, verse_end: null, relation: "quoted", prayer_id: "prayer-1" };
const tag = { id: "tag-1", name: "Folk", slug: "folk", type: "genre", is_top_level: true, description: null, aliases: [] };

// Rows with enough on them that a page makes every read it can.
const ROWS: Record<string, unknown[]> = {
  songs: ids.map(song),
  song_composers: ids.map((song_id) => ({ song_id })),
  song_lyricists: [{ song_id: ids[0] }],
  song_recording_artists: ids.map((song_id) => ({ song_id })),
  song_productions: ids.map((song_id) => ({ song_id })),
  song_sources: [{ id: "source-1", song_id: ids[0], ...passage }],
  user_songs: [],
  people: [{ id: "person-1", name: "Orla Fenwick", slug: "orla-fenwick", notes: null, song_composers: [{ count: 25 }], song_lyricists: [{ count: 1 }] }],
  artists: [{ id: "artist-1", name: "The Mooring", slug: "the-mooring", person: null, members: [], song_recording_artists: [{ count: 25 }], member_of: [{ group: { id: "artist-2", name: "The Mooring & Friends", slug: "the-mooring-friends", song_recording_artists: [{ count: 1 }] } }] }],
  productions: [{ id: "show-1", name: "Harbour Lights", slug: "harbour-lights", year: 1951, medium: null, song_productions: [{ count: 25 }] }],
  texts: [{ id: "text-1", slug: "lantern-hymn", title: "Lantern Hymn", year: null, notes: null, text_titles: [], text_credits: [], text_sources: [{ id: "source-2", ...passage, prayers: null }], text_tags: [], text_versions: [], songs: [{ count: 25 }] }],
  tunes: [{ id: "tune-1", slug: "fernhollow", name: "FERNHOLLOW", tune_label: "FERNHOLLOW", meter: null, year: null, notes: null, tune_credits: [], tune_tags: [], songs: [{ count: 25 }] }],
  prayers: [{ id: "prayer-1", slug: "evening-prayer", name: "Evening Prayer", aliases: [], tradition: "jewish", parent_id: null, sort: 1, notes: null }],
  tags: [tag],
  tag_relations: [],
};
const CALLS: Record<string, unknown> = {
  resolve_song_slug: ids[0],
  song_melodies: null,
  tag_song_pairs: ids.map((song_id) => ({ song_id })),
  browse_songs: ids.slice(0, 20).map(song),
  members_knowing: 3,
  browse_related: [],
  song_facets: { total: ids.length, year_min: null, year_max: null, options: {} },
  song_filter_meta: ids.map(song),
  tag_song_counts: [{ tag_id: tag.id, songs: ids.length }],
  traditional_culture_counts: [],
};

let reads: { what: string; tags: string[] }[] = [];

beforeEach(() => {
  reads = [];
  memo.clear();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://database.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon-key");
  vi.stubGlobal("fetch", async (input: string | URL, init: RequestInit & { next?: { tags?: string[] } }) => {
    const url = new URL(String(input));
    const name = url.pathname.replace(/^\/rest\/v1\/(rpc\/)?/, "");
    reads.push({ what: [init.method, name, url.search, init.body].filter(Boolean).join(" "), tags: init.next?.tags ?? [] });
    const answers = url.pathname.includes("/rpc/") ? CALLS : ROWS;
    // The scripture and the prayer index each look up the songs of the texts they found.
    if (name === "text_sources") return Response.json([{ id: "source-2", text_id: url.search.includes("book") ? "text-1" : "text-2", ...passage, texts: null }]);
    if (!(name in answers)) throw new Error(`This test has no answer for ${name}: add one to ROWS or CALLS.`);
    if (init.method === "HEAD") return new Response(null, { headers: { "content-range": "*/3" } });
    return Response.json(url.searchParams.has("id", `eq.${ids[0]}`) ? [song(ids[0])] : answers[name]);
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

// Runs every server component on the page, so a read added in a nested one counts too.
async function build(node: unknown): Promise<void> {
  if (Array.isArray(node)) { await Promise.all(node.map(build)); return; }
  if (!node || typeof node !== "object" || !("props" in node)) return;
  const { type, props } = node as ReactElement<{ children?: unknown }>;
  if (typeof type === "function" && type.constructor.name === "AsyncFunction") await build(await (type as (p: unknown) => Promise<unknown>)(props));
  else await build(props.children);
}

describe("database reads per catalogue page", () => {
  it("has a limit for every catalogue page", () => {
    expect([...routes].sort()).toEqual(Object.keys(BUDGETS).sort());
  });

  it.each(Object.entries(BUDGETS))("%s stays within its limit", async (route, budget) => {
    const page = (await import(join(app, route, "page.tsx"))) as Page;
    const props = { params: Promise.resolve(budget.params ?? {}) };
    await Promise.all([page.generateMetadata?.(props), Promise.resolve(page.default(props)).then(build)]);

    const list = reads.map((r) => r.what);
    expect(list.length, `${route} made ${list.length} reads:\n${list.join("\n")}`).toBeLessThanOrEqual(budget.reads);
    expect(list.filter((r, i) => list.indexOf(r) !== i), "reads made twice").toEqual([]);
    expect(reads.filter((r) => !r.tags.includes("catalogue")).map((r) => r.what), "reads without a cache tag, so a change never refreshes them").toEqual([]);
  });
});
