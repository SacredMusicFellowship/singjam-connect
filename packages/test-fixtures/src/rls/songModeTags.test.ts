import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { deleteRows, serviceClient } from "./localSupabase";

let db: SupabaseClient;
let songId: string;
const tag: Record<string, string> = {};

beforeAll(async () => {
  db = serviceClient();
  const { data: tags, error } = await db.from("tags").select("id, name").in("name", ["Hicaz", "Rast", "Sofyan", "Maqam"]).in("type", ["mode", "rhythm"]);
  if (error) throw error;
  for (const t of tags!) tag[t.name] = t.id;
  // A song of this file's own: other test files run at the same time and read the seeded songs' tags.
  songId = randomUUID();
  const { error: songError } = await db.from("songs").insert({ id: songId, title: "Mode Tags Test", slug: `mode-tags-test-${songId}` });
  if (songError) throw songError;
});

afterAll(async () => {
  await deleteRows(db, "songs", [songId]);
});

describe("song_tags: one maqam and one usul per song (migration 272)", () => {
  it("takes one maqam and one usul", async () => {
    const { error } = await db.from("song_tags").insert([{ song_id: songId, tag_id: tag.Hicaz }, { song_id: songId, tag_id: tag.Sofyan }]);
    expect(error).toBeNull();
  });

  it("refuses a second maqam", async () => {
    const { error } = await db.from("song_tags").insert({ song_id: songId, tag_id: tag.Rast });
    expect(error?.message).toBe("A song has one maqam. Remove the other before adding “Rast”.");
  });

  it("takes a new maqam once the old one is gone, as save_song replaces them", async () => {
    await db.from("song_tags").delete().eq("song_id", songId).eq("tag_id", tag.Hicaz);
    const { error } = await db.from("song_tags").insert({ song_id: songId, tag_id: tag.Rast });
    expect(error).toBeNull();
  });

  it("refuses a family tag as a song's maqam", async () => {
    await db.from("song_tags").delete().eq("song_id", songId).eq("tag_id", tag.Rast);
    const { error } = await db.from("song_tags").insert({ song_id: songId, tag_id: tag.Maqam });
    expect(error?.message).toBe("“Maqam” is a family. Pick one of the tags under it.");
  });
});
