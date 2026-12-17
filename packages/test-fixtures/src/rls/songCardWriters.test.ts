import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, expect, it } from "vitest";
import { buildScenario } from "../scenario";
import { serviceClient } from "./localSupabase";

let db: SupabaseClient;
const song = buildScenario().scenario.songs.find((s) => s.tune_id)!;

beforeAll(async () => {
  db = serviceClient();
  const { error } = await db.from("songs").update({ tune_id: null }).eq("id", song.id);
  if (error) throw error;
});

afterAll(async () => {
  await db.from("songs").update({ tune_id: song.tune_id }).eq("id", song.id);
});

it("song_cards sends the words' and the music's writers apart for a song of a shared text with no tune (migration 291)", async () => {
  const { data, error } = await db.rpc("song_cards", { p_song_ids: [song.id] });
  expect(error).toBeNull();
  expect(data[0].card_identity).toMatchObject({ tune: null, words: ["Ada Whitcombe"] });
  expect(data[0].card_identity.music).toHaveLength(1);
  expect(data[0].card_identity.music).not.toContain("Ada Whitcombe");
});
