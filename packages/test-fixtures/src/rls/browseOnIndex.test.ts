import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { E2E_PASSWORD } from "../constants";
import { buildScenario } from "../scenario";
import { anonClient, deleteNamed, deleteRows, serviceClient, signedInClient } from "./localSupabase";

// browse_songs and suggest_songs_for_user read song_search_index (migration 322, ENG-284 D3).

const { refs, scenario } = buildScenario();
const { admin, member } = refs.members;
// Comparisons cover only these: other files add and delete their own songs while this runs.
const songIds = scenario.songs.map((s) => s.id);
const run = randomUUID().slice(0, 8);

let db: SupabaseClient;
const added: string[] = [];

// Other test files write the catalogue and repertoires at the same time, so two reads can
// straddle one of their writes. Re-read before failing: a real difference stays.
async function eventually(check: () => Promise<void>, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      return await check();
    } catch (e) {
      if (i >= tries) throw e;
      await new Promise((r) => setTimeout(r, 300));
    }
  }
}

async function rpc(name: string, args: Record<string, unknown>, client = db) {
  const { data, error } = await client.rpc(name, args);
  expect(error, name).toBeNull();
  return data as Record<string, unknown>[];
}

beforeAll(() => {
  db = serviceClient();
});

// Other RLS files run at the same time and rely on the scenario's members staying as they
// are, so repertoire changes use a member of this file's own.
let throwawayId: string | undefined;
async function throwawayMember() {
  const email = `browse-member-${run}@example.test`;
  const { data, error } = await db.auth.admin.createUser({ email, password: E2E_PASSWORD, email_confirm: true });
  expect(error).toBeNull();
  throwawayId = data.user!.id;
  return { id: throwawayId, client: await signedInClient(email) };
}

afterAll(async () => {
  if (throwawayId) await db.auth.admin.deleteUser(throwawayId);
  if (added.length) await deleteRows(db, "songs", added);
  await deleteNamed(db, "people", `%${run}%`);
});

describe("browse_songs gives what the migration 280 body gave", () => {
  const calls: [string, Record<string, unknown>][] = [
    ["popularity", { p_limit: 200 }],
    ["popularity page 2", { p_limit: 20, p_offset: 20 }],
    ["title a–z", { p_sort: "title_asc", p_limit: 200 }],
    ["title z–a", { p_sort: "title_desc", p_limit: 200 }],
    ["genre and language", { p_genres: ["Hymn", "Gospel", "Folk"], p_languages: ["English", "Hebrew"], p_limit: 200 }],
    ["themes, cultures, forms, occasions, communities", {
      p_themes: ["Praise"], p_cultures: ["Irish"], p_forms: ["Round"], p_occasions: ["Christmas"], p_communities: ["Catholic"], p_limit: 200,
    }],
    ["years", { p_year_min: 1900, p_year_max: 1999, p_limit: 200 }],
    ["keys any case", { p_vibes: ["BALLAD"], p_tonalities: ["major"], p_meters: ["4/4"], p_limit: 200 }],
    ["one key", { p_vibe: "Ballad", p_tonality: "Major", p_meter: "4/4", p_limit: 200 }],
  ];

  for (const [label, filters] of calls) {
    it(label, async () => {
      const args = { p_song_ids: songIds, ...filters };
      await eventually(async () => {
        const [old, now] = await Promise.all([rpc("browse_songs_v280", args), rpc("browse_songs", args)]);
        expect(now).toEqual(old);
      });
    });
  }

  it("for a list of song ids", async () => {
    const args = { p_song_ids: songIds.slice(0, 30), p_limit: 200 };
    await eventually(async () => {
      const [old, now] = await Promise.all([rpc("browse_songs_v280", args), rpc("browse_songs", args)]);
      expect(now.length).toBe(30);
      expect(now).toEqual(old);
    });
  });
});

describe("browse_songs sees catalogue and repertoire changes at once", () => {
  it("finds a new song by its tags and counts a member adding it", async () => {
    const { data: id, error } = await db.rpc("add_song", {
      payload: {
        id: randomUUID(),
        submitter: admin.profile.username,
        title: `Browse Song ${run}`,
        composers: [`Browse Writer ${run}`],
        tags: [
          { type: "genre", name: "Alternative Rock" },
          { type: "language", name: "German" },
        ],
      },
    });
    expect(error).toBeNull();
    added.push(id as string);

    const find = async () =>
      (await rpc("browse_songs", { p_genres: ["Alternative Rock"], p_song_ids: [id], p_limit: 5 }))[0];
    expect((await find())?.popularity).toBe(0);

    const { id: memberId, client: asMember } = await throwawayMember();
    expect(
      (await asMember.from("user_songs").insert({ user_id: memberId, song_id: id, confidence: "lead" })).error,
    ).toBeNull();
    expect((await find())?.popularity).toBe(1);
    const mine = await rpc("browse_songs", { p_repertoire: "mine", p_song_ids: [id] }, asMember);
    expect(mine.map((r) => r.song_id)).toEqual([id]);
  });
});

describe("suggest_songs_for_user ranks by shared tags, then popularity", () => {
  it("matches the rule worked out from the tables", async () => {
    const asMember = await signedInClient(member.auth.email);
    await eventually(async () => {
      const [mine, all, tags, songs, got] = await Promise.all([
        db.from("user_songs").select("song_id").eq("user_id", member.profile.id),
        db.from("user_songs").select("song_id"),
        db.from("song_tags").select("song_id, tags!inner(type, name)").in("tags.type", ["genre", "culture", "community"]),
        db.from("songs").select("id").in("id", songIds).order("title").order("id"),
        rpc("suggest_songs_for_user", { p_user_id: member.profile.id, p_limit: 200 }, asMember),
      ]);
      const own = new Set(mine.data!.map((r) => r.song_id));
      const pop = new Map<string, number>();
      for (const r of all.data!) pop.set(r.song_id, (pop.get(r.song_id) ?? 0) + 1);
      const tagsOf = new Map<string, Set<string>>();
      for (const r of tags.data as unknown as { song_id: string; tags: { type: string; name: string } }[]) {
        const key = `${r.tags.type}:${r.tags.name}`;
        tagsOf.set(r.song_id, (tagsOf.get(r.song_id) ?? new Set()).add(key));
      }
      const liked = new Set([...own].flatMap((s) => [...(tagsOf.get(s) ?? [])]));
      // Ties keep the database's own title, id order (its collation, not JavaScript's).
      const expected = songs
        .data!.map((s, rank) => ({
          id: s.id as string,
          rank,
          total: [...(tagsOf.get(s.id) ?? [])].filter((t) => liked.has(t)).length * 3 + (pop.get(s.id) ?? 0),
        }))
        .filter((s) => !own.has(s.id) && (pop.get(s.id) ?? 0) > 0)
        .sort((a, b) => b.total - a.total || a.rank - b.rank)
        .slice(0, 200);
      expect(got.length).toBeGreaterThan(0);
      expect(got.map((r) => r.song_id as string).filter((id) => songIds.includes(id))).toEqual(expected.map((s) => s.id));
    });
  });
});

describe("the previous bodies are for service_role only", () => {
  it("visitors and members can't call them", async () => {
    for (const client of [anonClient(), await signedInClient(member.auth.email)]) {
      expect((await client.rpc("browse_songs_v280", { p_limit: 1 })).error).not.toBeNull();
      expect(
        (await client.rpc("suggest_songs_for_user_v276", { p_user_id: member.profile.id, p_limit: 1 })).error,
      ).not.toBeNull();
    }
  });
});
