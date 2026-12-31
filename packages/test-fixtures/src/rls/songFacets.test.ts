import type { SupabaseClient } from "@supabase/supabase-js";
import {
  deriveSongFacets, expandFilterState, loadSongFilterMeta, loadTagHierarchy, MULTI_FILTER_DIMS,
  yearRange, type MultiFilterDim, type SongFacets, type SongFilterMeta, type SongFilterState, type TagHierarchy,
} from "@singjam/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildScenario } from "../scenario";
import { anonClient, serviceClient, signedInClient } from "./localSupabase";

// song_facets (migration 325, ENG-284 B14) counts filters in the database by the rules
// deriveSongFacets uses in the browser.

const { refs } = buildScenario();
const { member } = refs.members;

const none = (): SongFilterState => ({
  genres: new Set(), languages: new Set(), themes: new Set(), cultures: new Set(), forms: new Set(), occasions: new Set(), communities: new Set(),
  vibe: "", tonality: "", meter: "", yearMin: "", yearMax: "",
});

const args = (f: SongFilterState) => ({
  ...Object.fromEntries(MULTI_FILTER_DIMS.map((dim) => [`p_${dim}`, f[dim].size ? [...f[dim]] : null])),
  p_vibe: f.vibe || null, p_tonality: f.tonality || null, p_meter: f.meter || null,
  p_year_min: yearRange(f).from, p_year_max: yearRange(f).to,
});

let db: SupabaseClient;
let ids: string[];
let hierarchy: TagHierarchy;
let songs: SongFilterMeta[];

async function facets(extra: Record<string, unknown>, client = db): Promise<SongFacets> {
  const { data: got, error } = await client.rpc("song_facets", { p_song_ids: ids, ...extra });
  expect(error).toBeNull();
  return got as SongFacets;
}

beforeAll(async () => {
  db = serviceClient();
  // The seeded songs, which no other test file changes.
  ids = [...refs.songs, refs.ilahi, ...refs.hymnSettings].map((s) => s.id);
  [hierarchy, songs] = await Promise.all([loadTagHierarchy(db), loadSongFilterMeta(db, ids)]);
});

describe("song_facets agrees with the browser's filter rules", () => {
  const cases: [string, Partial<SongFilterState>][] = [
    ["no filters", {}],
    ["one genre", { genres: new Set(["Folk"]) }],
    ["a parent genre covers those below it", { genres: new Set(["Rock"]) }],
    ["two filters of one kind and one of another", { genres: new Set(["Folk", "Gospel"]), vibe: "Ballad" }],
    ["a form", { forms: new Set(["Shanty"]) }],
    ["a key", { tonality: "Major" }],
    ["a meter", { meter: "4/4" }],
    ["years", { yearMin: "1950", yearMax: "1999" }],
    ["years the wrong way round", { yearMin: "1999", yearMax: "1950" }],
    ["from a year", { yearMin: "1980", genres: new Set(["Folk"]) }],
    ["filters no song passes", { genres: new Set(["Folk"]), forms: new Set(["Shanty"]), yearMax: "1700" }],
  ];

  for (const [label, some] of cases) {
    it(label, async () => {
      const state = { ...none(), ...some };
      const got = await facets(args(expandFilterState(state, hierarchy)));
      expect(got).toEqual(deriveSongFacets(songs, state, hierarchy));
    });
  }
});

// The seeded songs have few of these tags, so two throwaway songs carry one of each.
describe("every kind of tag has its own count", () => {
  const TYPES: Record<MultiFilterDim, string> = {
    genres: "genre", forms: "form", occasions: "occasion", communities: "community", cultures: "culture", languages: "language", themes: "theme",
  };
  const own: string[] = [];
  const used = {} as Record<MultiFilterDim, string>;
  let meta: SongFilterMeta[];

  beforeAll(async () => {
    const { data: added, error } = await db.from("songs").insert([1, 2].map((n) => ({ title: `Facet Tag Test ${n}`, slug: "x", vibe: "Banger" }))).select("id");
    expect(error).toBeNull();
    own.push(...added!.map((s) => s.id as string));
    for (const dim of MULTI_FILTER_DIMS) {
      const { data: tags } = await db.from("tags").select("id, name").eq("type", TYPES[dim]).order("name").limit(2);
      used[dim] = tags![0].name;
      const { error: tagError } = await db.from("song_tags").insert(tags!.map((t, i) => ({ song_id: own[i], tag_id: t.id })));
      expect(tagError).toBeNull();
    }
    meta = await loadSongFilterMeta(db, own);
  });
  afterAll(async () => { await db.from("songs").delete().in("id", own); });

  for (const dim of MULTI_FILTER_DIMS) {
    it(dim, async () => {
      const state = { ...none(), [dim]: new Set([used[dim]]) };
      const got = await facets({ ...args(expandFilterState(state, hierarchy)), p_song_ids: own });
      expect(got).toEqual(deriveSongFacets(meta, state, hierarchy));
      expect(got.total).toBeGreaterThan(0);
      expect(got.options[dim]!.map((o) => o.value)).toContain(used[dim]);
    });
  }
});

describe("who can count", () => {
  it("a visitor gets the same counts, and leaving out their songs changes nothing", async () => {
    const all = await facets({});
    expect(all.total).toBe(ids.length);
    expect(await facets({}, anonClient())).toEqual(all);
    expect(await facets({ p_exclude_mine: true }, anonClient())).toEqual(all);
  });

  it("leaves out only the asking member's own songs", async () => {
    const { count } = await db.from("user_songs").select("song_id", { count: "exact", head: true }).eq("user_id", member.profile.id).in("song_id", ids);
    expect(count).toBeGreaterThan(0);
    const got = await facets({ p_exclude_mine: true }, await signedInClient(member.auth.email));
    expect(got.total).toBe(ids.length - count!);
  });

  it("counts nothing for an empty list", async () => {
    expect(await facets({ p_song_ids: [] })).toEqual({ total: 0, year_min: null, year_max: null, options: {} });
  });
});
