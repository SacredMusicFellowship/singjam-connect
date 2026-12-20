import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildScenario } from "../scenario";
import { anonClient, serviceClient, signedInClient } from "./localSupabase";

const { scenario, refs } = buildScenario();
const { member, newcomer, editor } = refs.members;
const songId = scenario.songs[0].id;

let asMember: SupabaseClient;
let asNewcomer: SupabaseClient;
let asEditor: SupabaseClient;
let asService: SupabaseClient;
let reportId: string;

beforeAll(async () => {
  [asMember, asNewcomer, asEditor] = await Promise.all([member, newcomer, editor].map((m) => signedInClient(m.auth.email)));
  asService = serviceClient();
  const { data, error } = await asService
    .from("song_reports")
    .insert({ song_id: songId, reporter_id: member.profile.id, areas: ["title", "tags"], note: "RLS test report" })
    .select("id")
    .single();
  if (error) throw error;
  reportId = data.id;
});

afterAll(async () => {
  await asService.from("song_reports").delete().eq("id", reportId);
});

const sees = async (client: SupabaseClient) => {
  const { data, error } = await client.from("song_reports").select("id").eq("id", reportId);
  expect(error).toBeNull();
  return data!.length === 1;
};

describe("song_reports: only the reporter and song editors see a report (migration 308)", () => {
  it("shows the reporter their own report and song editors every report", async () => {
    expect(await sees(asMember)).toBe(true);
    expect(await sees(asEditor)).toBe(true);
  });

  it("hides it from other members and signed-out visitors", async () => {
    expect(await sees(asNewcomer)).toBe(false);
    expect(await sees(anonClient())).toBe(false);
  });

  it("refuses writes from members, even the reporter: they go through the server", async () => {
    const insert = await asMember.from("song_reports").insert({ song_id: songId, reporter_id: member.profile.id, areas: ["words"], note: "x" });
    expect(insert.error).not.toBeNull();
    const update = await asMember.from("song_reports").update({ status: "fixed" }).eq("id", reportId).select("id");
    expect(update.data ?? []).toEqual([]);
    const { data } = await asService.from("song_reports").select("status").eq("id", reportId).single();
    expect(data!.status).toBe("open");
  });

  it("only stores known areas, and at least one", async () => {
    for (const areas of [[], ["chart"], ["title", "bogus"]]) {
      const { error } = await asService.from("song_reports").insert({ song_id: songId, reporter_id: member.profile.id, areas, note: "x" });
      expect(error?.code).toBe("23514");
    }
  });
});
