import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildScenario } from "../scenario";
import { anonClient, deleteRows, serviceClient, signedInClient } from "./localSupabase";

// Migration 326: the songs a song page lists under "other melodies" and "also sung to this tune".

const { refs } = buildScenario();
const { member, admin } = refs.members;
const run = randomUUID().slice(0, 8);
const tuneId = randomUUID();
const textId = randomUUID();
const known = randomUUID();
const unknown = randomUUID();
const current = randomUUID();
const settingA = randomUUID();
const settingB = randomUUID();
const doomed = Array.from({ length: 16 }, () => randomUUID());
const ids = [known, unknown, current, settingA, settingB, ...doomed];

let db: SupabaseClient;

async function sameTune(client: SupabaseClient, id: string): Promise<string[]> {
  const { data, error } = await client.rpc("song_melodies", { p_song_id: id });
  expect(error).toBeNull();
  return data.same_tune.map((s: { song_id: string }) => s.song_id);
}

beforeAll(async () => {
  db = serviceClient();
  for (const { error } of [
    await db.from("tunes").insert({ id: tuneId, name: `Related Tune ${run}`, slug: `related-tune-${run}` }),
    await db.from("texts").insert({ id: textId, title: `Related Text ${run}`, slug: `related-text-${run}` }),
    await db.from("songs").insert([
      { id: unknown, title: `Alpha Unknown ${run}`, tune_id: tuneId, text_id: null },
      { id: current, title: `Middle Current ${run}`, tune_id: tuneId, text_id: null },
      { id: known, title: `Zulu Known ${run}`, tune_id: tuneId, text_id: null },
    ]),
    await db.from("user_songs").insert([member, admin].map((m) => ({ user_id: m.profile.id, song_id: known, confidence: "lead" }))),
  ]) expect(error).toBeNull();
});

afterAll(async () => {
  await deleteRows(db, "songs", ids);
  await deleteRows(db, "tunes", [tuneId]);
  await deleteRows(db, "texts", [textId]);
});

describe("songs on the same tune", () => {
  it("list each other when none has a text, best known first, for visitors and members alike", async () => {
    expect(await sameTune(anonClient(), current)).toEqual([known, unknown]);
    expect(await sameTune(await signedInClient(member.auth.email), current)).toEqual([known, unknown]);
  });

  it("leave out another setting of the same text, which is listed as another melody", async () => {
    const { error } = await db.from("songs").insert([
      { id: settingA, title: `Setting A ${run}`, tune_id: tuneId, text_id: textId },
      { id: settingB, title: `Setting B ${run}`, tune_id: null, text_id: textId },
    ]);
    expect(error).toBeNull();
    expect(await sameTune(anonClient(), settingA)).toEqual([known, unknown, current]);
    const { data } = await anonClient().rpc("song_melodies", { p_song_id: settingA });
    expect(data.other_melodies.map((s: { song_id: string }) => s.song_id)).toEqual([settingB]);
  });
});

describe("deleting songs while the whole search index is rebuilt", () => {
  it("waits its turn instead of failing with a deadlock", { timeout: 20_000 }, async () => {
    const { error } = await db.from("songs").insert(doomed.map((id, i) => ({ id, title: `Doomed ${i} ${run}` })));
    expect(error).toBeNull();
    const results = await Promise.all([
      ...Array.from({ length: 3 }, () => db.rpc("mark_catalogue_changed", { p_song_ids: null, p_source: `test ${run}` })),
      ...doomed.map((id) => db.from("songs").delete().eq("id", id)),
    ]);
    expect(results.map((r) => r.error?.message).filter(Boolean)).toEqual([]);
  });
});
