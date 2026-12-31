import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, expect, it } from "vitest";
import { buildScenario } from "../scenario";
import { deleteRows, serviceClient } from "./localSupabase";

let db: SupabaseClient;
const seeded = buildScenario().scenario.songs.find((s) => s.tune_id)!;
// A song of the same shared text with no tune, built here: other test files run at the
// same time and rely on the seeded song keeping its tune.
const songId = randomUUID();

beforeAll(async () => {
  db = serviceClient();
  const { error } = await db.from("songs").insert({ id: songId, title: seeded.title, slug: `song-card-writers-${songId}`, text_id: seeded.text_id, tune_id: null });
  if (error) throw error;
  const [composers, lyricists] = await Promise.all([
    db.from("song_composers").select("person_id").eq("song_id", seeded.id),
    db.from("song_lyricists").select("person_id").eq("song_id", seeded.id),
  ]);
  for (const r of [
    await db.from("song_composers").insert(composers.data!.map((c) => ({ song_id: songId, person_id: c.person_id }))),
    await db.from("song_lyricists").insert(lyricists.data!.map((l) => ({ song_id: songId, person_id: l.person_id }))),
  ])
    if (r.error) throw r.error;
});

afterAll(async () => {
  await deleteRows(db, "songs", [songId]);
});

it("song_cards sends the words' and the music's writers apart for a song of a shared text with no tune (migration 291)", async () => {
  const { data, error } = await db.rpc("song_cards", { p_song_ids: [songId] });
  expect(error).toBeNull();
  expect(data[0].card_identity).toMatchObject({ tune: null, words: ["Ada Whitcombe"] });
  expect(data[0].card_identity.music).toHaveLength(1);
  expect(data[0].card_identity.music).not.toContain("Ada Whitcombe");
});
