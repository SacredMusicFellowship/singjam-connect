import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildScenario } from "../scenario";
import { anonClient, deleteRows, serviceClient, signedInClient } from "./localSupabase";

// song_cards reuses one query plan for lists of up to 30 songs and plans longer ones for
// their own ids (migration 323, ENG-303). Which one ran must never show in the cards.
// The songs here are this file's own: other test files run at the same time.

const { refs } = buildScenario();
const run = randomUUID().slice(0, 8);
const tuneId = randomUUID();
const textId = randomUUID();
const productionId = randomUUID();
const songs = Array.from({ length: 31 }, (_, i) => ({
  id: randomUUID(),
  title: `Card Plan ${run} ${String(i).padStart(2, "0")}`,
  slug: `card-plan-${run}-${i}`,
  first_line: `First line ${i}`,
  // The first two share a tune with different words, so each is the other's same-tune song.
  tune_id: i < 2 ? tuneId : null,
  text_id: i === 1 ? textId : null,
}));
const ids = songs.map((s) => s.id);

type Card = { song_id: string; card: { card_identity: { tune: string | null; first_line: string | null } } };

let db: SupabaseClient;

async function cards(client: SupabaseClient, songIds: string[]): Promise<Card[]> {
  const { data, error } = await client.rpc("song_cards", { p_song_ids: songIds });
  expect(error).toBeNull();
  return (data as Card[]).sort((a, b) => a.song_id.localeCompare(b.song_id));
}

async function melodies(songId: string) {
  const { data, error } = await anonClient().rpc("song_melodies", { p_song_id: songId });
  expect(error).toBeNull();
  return data as { other_melodies: unknown[]; same_tune: { song_id: string; card: Card["card"] }[]; known_tune: unknown };
}

beforeAll(async () => {
  db = serviceClient();
  const tune = await db.from("tunes").insert({ id: tuneId, name: `Card Plan Tune ${run}`, slug: `card-plan-tune-${run}` });
  if (tune.error) throw tune.error;
  const text = await db.from("texts").insert({ id: textId, title: `Card Plan Text ${run}`, slug: `card-plan-text-${run}` });
  if (text.error) throw text.error;
  const added = await db.from("songs").insert(songs);
  if (added.error) throw added.error;
  // The seeded data has no show or tagged tune, and the checks below need a row in every table.
  const show = await db.from("productions").insert({ id: productionId, name: `Card Plan Show ${run}` });
  if (show.error) throw show.error;
  const onShow = await db.from("song_productions").insert({ song_id: ids[0], production_id: productionId });
  if (onShow.error) throw onShow.error;
  const tag = await db.from("tags").select("id").eq("type", "culture").order("name").limit(1).single();
  if (tag.error) throw tag.error;
  const tagged = await db.from("tune_tags").insert({ tune_id: tuneId, tag_id: tag.data.id });
  if (tagged.error) throw tagged.error;
});

afterAll(async () => {
  await deleteRows(db, "songs", ids);
  await deleteRows(db, "productions", [productionId]);
  await deleteRows(db, "tunes", [tuneId]);
  await deleteRows(db, "texts", [textId]);
});

describe("song_cards", () => {
  it("gives the same cards for a list of 31 songs as for 30 and 1", async () => {
    const all = await cards(anonClient(), ids);
    expect(all).toHaveLength(31);
    expect([...(await cards(anonClient(), ids.slice(0, 30))), ...(await cards(anonClient(), ids.slice(30)))].sort((a, b) => a.song_id.localeCompare(b.song_id))).toEqual(all);
    expect(all.find((c) => c.song_id === ids[0])!.card.card_identity).toMatchObject({ tune: `Card Plan Tune ${run}`, first_line: "First line 0" });
  });

  it("gives visitors, members and the server the same cards", async () => {
    const visitor = await cards(anonClient(), ids.slice(0, 3));
    expect(visitor).toHaveLength(3);
    expect(await cards(await signedInClient(refs.members.member.auth.email), ids.slice(0, 3))).toEqual(visitor);
    expect(await cards(db, ids.slice(0, 3))).toEqual(visitor);
  });

  it("returns nothing for an empty list or an unknown song", async () => {
    expect(await cards(anonClient(), [])).toEqual([]);
    expect(await cards(anonClient(), [randomUUID()])).toEqual([]);
    const none = await anonClient().rpc("song_cards", { p_song_ids: null });
    expect(none.error).toBeNull();
    expect(none.data).toEqual([]);
  });

  it("reads at most 500 songs when called directly", async () => {
    const strangers = Array.from({ length: 499 }, () => randomUUID());
    expect((await cards(anonClient(), [...strangers, ids[0], ids[1]])).map((c) => c.song_id)).toEqual([ids[0]]);
  });
});

describe("song_melodies", () => {
  it("lists a song sharing the tune, with its card", async () => {
    const found = await melodies(ids[0]);
    expect(found.other_melodies).toEqual([]);
    expect(found.same_tune.map((s) => s.song_id)).toEqual([ids[1]]);
    expect(found.same_tune[0].card).toEqual((await cards(anonClient(), [ids[1]]))[0].card);
  });

  it("returns empty lists for a song with no other melody and no shared tune", async () => {
    expect(await melodies(ids[5])).toEqual({ other_melodies: [], same_tune: [], known_tune: null });
  });
});

// song_cards skips row-level security, so a table that starts hiding rows would still show
// them on cards. If this fails, make song_cards filter that table's rows itself.
// scripts/check-repo-rules.mjs catches a new policy that hides rows no test has.
describe("every table song_cards reads is public", () => {
  const tables = [
    "songs", "people", "artists", "productions", "song_composers", "song_lyricists", "song_productions",
    "song_recording_artists", "song_sources", "texts", "text_sources", "prayers", "tunes", "tags", "song_tags",
    "tag_relations", "tune_credits", "tune_tags",
  ];
  const count = async (client: SupabaseClient, table: string) => {
    const { count: n, error } = await client.from(table).select("*", { count: "exact", head: true });
    expect(error, table).toBeNull();
    expect(n, table).toBeGreaterThan(0);
    return n;
  };

  it.each(tables)("%s", async (table) => {
    // Other files write these tables meanwhile, so count again before failing.
    await expect
      .poll(async () => {
        const [visitor, server] = await Promise.all([count(anonClient(), table), count(db, table)]);
        return visitor === server;
      }, { timeout: 4000 })
      .toBe(true);
  });
});
