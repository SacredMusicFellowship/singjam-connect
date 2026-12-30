import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildScenario } from "../scenario";
import { serviceClient, signedInClient } from "./localSupabase";

// What the change log records for the page refresh (migration 324, ENG-284 B4). Other test
// files write the catalogue at the same time, so every check looks only at this file's rows, or repeats where a row can't be told apart.

const { refs } = buildScenario();
const run = randomUUID().slice(0, 8);

let db: SupabaseClient;
let songId: string;
let textId: string;
let tuneId: string;
let artistId: string;
let personId: string;
let prayerId: string;

type Change = { id: number; song_ids: string[] | null; source: string; song_pages_only: boolean; refreshed_at: string | null };

async function one<T>(query: PromiseLike<{ data: T | null; error: unknown }>): Promise<T> {
  const { data, error } = await query;
  expect(error).toBeNull();
  return data as T;
}

async function changesFrom(write: () => PromiseLike<{ error: unknown }>, source: string): Promise<Change[]> {
  const last = await one<{ id: number }[]>(db.from("catalogue_changes").select("id").order("id", { ascending: false }).limit(1));
  expect((await write()).error).toBeNull();
  return one<Change[]>(db.from("catalogue_changes").select("id, song_ids, source, song_pages_only, refreshed_at").gt("id", last[0]?.id ?? 0).eq("source", source).order("id"));
}

const forSong = (changes: Change[]) => changes.filter((c) => c.song_ids?.includes(songId));

beforeAll(async () => {
  db = serviceClient();
  const id = async (table: string, row: object) => (await one<{ id: string }>(db.from(table).insert(row).select("id").single())).id;
  textId = await id("texts", { title: `Refresh Text ${run}`, slug: "x" });
  tuneId = await id("tunes", { name: `Refresh Tune ${run}`, slug: "x" });
  artistId = await id("artists", { name: `Refresh Band ${run}` });
  personId = await id("people", { name: `Refresh Writer ${run}` });
  prayerId = await id("prayers", { name: `Refresh Prayer ${run}`, slug: "x", tradition: "jewish" });
  songId = await id("songs", { title: `Refresh Song ${run}`, text_id: textId, tune_id: tuneId });
  await one(db.from("song_recording_artists").insert({ song_id: songId, artist_id: artistId, position: 0 }));
});

afterAll(async () => {
  await db.from("songs").delete().eq("id", songId);
  await db.from("texts").delete().eq("id", textId);
  await db.from("tunes").delete().eq("id", tuneId);
  await db.from("prayers").delete().eq("id", prayerId);
  await db.from("artists").delete().like("name", `%${run}%`);
  await db.from("people").delete().like("name", `%${run}%`);
});

describe("the hourly YouTube job (migration 324)", () => {
  const recording = (values: object) => () => db.from("song_recording_artists").update(values).eq("song_id", songId).eq("artist_id", artistId);

  it("logs nothing when it only records that it checked a link", async () => {
    expect(forSong(await changesFrom(recording({ youtube_checked_at: new Date().toISOString() }), "song_recording_artists"))).toEqual([]);
    expect(forSong(await changesFrom(recording({ youtube_ok: false }), "song_recording_artists"))).toEqual([]);
  });

  it("logs a new link for the song's own page only", async () => {
    const changes = forSong(await changesFrom(
      recording({ youtube_url: "https://www.youtube.com/watch?v=abcdefghijk", youtube_ok: true, youtube_checked_at: new Date().toISOString() }),
      "song_recording_artists",
    ));
    expect(changes).toMatchObject([{ song_ids: [songId], song_pages_only: true, refreshed_at: null }]);
  });

  it("logs a change that lists show too, such as the year, for the lists as well", async () => {
    const changes = forSong(await changesFrom(recording({ year: 1987, youtube_url: null }), "song_recording_artists"));
    expect(changes).toMatchObject([{ song_ids: [songId], song_pages_only: false }]);
  });
});

describe("songs filling themselves in", () => {
  it("logs the finish for the song's own page only, and not the start", async () => {
    const at = new Date().toISOString();
    expect(forSong(await changesFrom(() => db.from("songs").update({ enrichment_started_at: at }).eq("id", songId), "songs"))).toEqual([]);
    expect(forSong(await changesFrom(() => db.from("songs").update({ enrichment_finished_at: at }).eq("id", songId), "songs")))
      .toMatchObject([{ song_pages_only: true }]);
  });
});

describe("tables the log used to miss", () => {
  const added = (table: string, row: () => object) => [table, row] as const;
  it.each([
    added("text_versions", () => ({ text_id: textId, kind: "original", language: "en", body: "Lift every voice", license: "public_domain" })),
    added("text_sources", () => ({ text_id: textId, corpus: "tanakh", book: "Psalms", chapter_start: 96 })),
    added("text_credits", () => ({ text_id: textId, person_id: personId, role: "author" })),
    added("tune_credits", () => ({ tune_id: tuneId, person_id: personId, role: "composer" })),
    added("song_sources", () => ({ song_id: songId, corpus: "liturgy", citation: `Refresh ${run}`, prayer_id: prayerId })),
  ])("logs a new row in %s, and its removal, for the songs it shows on", async (table, row) => {
    expect(forSong(await changesFrom(() => db.from(table).insert(row()), table))).toMatchObject([{ song_pages_only: false, refreshed_at: null }]);
    if (table === "song_sources") return;
    const [col, value] = table === "tune_credits" ? ["tune_id", tuneId] : ["text_id", textId];
    expect(forSong(await changesFrom(() => db.from(table).delete().eq(col, value), table))).toHaveLength(1);
  });

  it("logs an edited prayer for the songs that sing it", async () => {
    expect(forSong(await changesFrom(() => db.from("prayers").update({ notes: "Sung on Friday night" }).eq("id", prayerId), "prayers"))).toHaveLength(1);
  });

  it("logs a duo's members for the duo's songs", async () => {
    const member = await one<{ id: string }>(db.from("artists").insert({ name: `Refresh Singer ${run}` }).select("id").single());
    expect(forSong(await changesFrom(() => db.from("artist_members").insert({ group_id: artistId, member_id: member.id }), "artist_members"))).toHaveLength(1);
  });

  it("logs a song editor's own write", async () => {
    const editor = await signedInClient(refs.members.editor.auth.email);
    const changes = await changesFrom(() => editor.from("text_versions").insert({ text_id: textId, kind: "translation", language: "de", body: "Hebt an", license: "public_domain" }), "text_versions");
    expect(forSong(changes)).toHaveLength(1);
  });
});

describe("changes only the song's own page shows", () => {
  it("logs a renamed composer of the song's tune", async () => {
    await one(db.from("tune_credits").insert({ tune_id: tuneId, person_id: personId, role: "composer" }));
    const changes = await changesFrom(() => db.from("people").update({ name: `Refresh Composer ${run}` }).eq("id", personId), "people");
    expect(forSong(changes)).toHaveLength(1);
  });

  it("logs a renamed tag on the song's tune", async () => {
    const tag = await one<{ id: string }>(db.from("tags").insert({ name: `Refresh Mode ${run}`, slug: `refresh-mode-${run}`, type: "mode" }).select("id").single());
    try {
      await one(db.from("tune_tags").insert({ tune_id: tuneId, tag_id: tag.id }));
      expect(forSong(await changesFrom(() => db.from("tags").update({ name: `Refresh Scale ${run}` }).eq("id", tag.id), "tags"))).toHaveLength(1);
    } finally {
      await db.from("tags").delete().eq("id", tag.id);
    }
  });

  it("logs a renamed or readdressed tag for the songs on the tags below it", async () => {
    const tag = (name: string) => one<{ id: string }>(db.from("tags").insert({ name: `${name} ${run}`, slug: `${name.toLowerCase()}-${run}`, type: "mode" }).select("id").single());
    const [parent, child] = [await tag("Family"), await tag("Member")];
    try {
      await one(db.from("tag_relations").insert({ tag_id: child.id, related_tag_id: parent.id, kind: "parent" }));
      await one(db.from("tune_tags").insert({ tune_id: tuneId, tag_id: child.id }));
      expect(forSong(await changesFrom(() => db.from("tags").update({ name: `Clan ${run}` }).eq("id", parent.id), "tags"))).toHaveLength(1);
      expect(forSong(await changesFrom(() => db.from("tags").update({ slug: `moved-${run}` }).eq("id", child.id), "tags"))).toHaveLength(1);
      expect(forSong(await changesFrom(() => db.from("tags").update({ description: "A scale" }).eq("id", child.id), "tags"))).toEqual([]);
    } finally {
      await db.from("tags").delete().in("id", [parent.id, child.id]);
    }
  });

  it.each([
    ["moved to another text", (id: string) => db.from("songs").update({ text_id: null }).eq("id", id)],
    ["deleted", (id: string) => db.from("songs").delete().eq("id", id)],
  ])("logs the songs that linked a song that's %s", async (_, change) => {
    const other = await one<{ id: string }>(db.from("songs").insert({ title: `Refresh Sibling ${run}`, text_id: textId }).select("id").single());
    try {
      expect(forSong(await changesFrom(() => change(other.id), "songs"))).toHaveLength(1);
    } finally {
      await db.from("songs").delete().eq("id", other.id);
    }
  });
});

// These entries hold no song, so nothing in them says whose they are. A new row's created_at is its
// transaction's time, and so is its entry's changed_at. An edit or a delete has no such stamp: those
// repeat, so another file's write in the same moment can't stand in for all of them.
describe("changes that reach no song", () => {
  const reachesNone = (c: Change) => c.song_ids?.length === 0 && !c.song_pages_only;
  const names = Array.from({ length: 5 }, (_, i) => `Refresh Unused ${i} ${run}`);

  it("logs an edited text nothing sets with no songs, so the lists refresh", async () => {
    const lone = await one<{ id: string }>(db.from("texts").insert({ title: `Refresh Lone Text ${run}`, slug: "x" }).select("id").single());
    try {
      let logged = 0;
      for (const name of names)
        logged += Number((await changesFrom(() => db.from("texts").update({ notes: name }).eq("id", lone.id), "texts")).some(reachesNone));
      expect(logged).toBe(names.length);
    } finally {
      await db.from("texts").delete().eq("id", lone.id);
    }
  });

  it.each([
    ["people", { name: `Refresh Newcomer ${run}` }],
    ["tags", { name: names[0], slug: `refresh-unused-${run}`, type: "theme" }],
  ])("logs a new entry in %s that no song uses", async (table, row) => {
    const { created_at } = await one<{ created_at: string }>(db.from(table).insert(row).select("created_at").single());
    try {
      const changes = await one<Change[]>(db.from("catalogue_changes").select("id, song_ids, source, song_pages_only, refreshed_at").eq("source", table).eq("changed_at", created_at));
      expect(changes.filter(reachesNone)).toHaveLength(1);
    } finally {
      await db.from(table).delete().eq("name", row.name);
    }
  });

  it("logs a deleted tag that no song uses", async () => {
    await one(db.from("tags").insert(names.map((name, i) => ({ name, slug: `refresh-gone-${i}-${run}`, type: "theme" }))));
    let logged = 0;
    for (const name of names) logged += Number((await changesFrom(() => db.from("tags").delete().eq("name", name), "tags")).some(reachesNone));
    expect(logged).toBe(names.length);
  });

  it("logs nothing when a statement touches no row", async () => {
    // No other file writes song_productions for a song that doesn't exist, but others may write the
    // table, so only entries without songs count.
    const changes = await changesFrom(() => db.from("song_productions").delete().eq("song_id", randomUUID()), "song_productions");
    expect(changes.filter((c) => c.song_ids?.length === 0)).toEqual([]);
  });
});
