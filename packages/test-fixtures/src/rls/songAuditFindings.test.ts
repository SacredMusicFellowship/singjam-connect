import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildScenario } from "../scenario";
import { anonClient, serviceClient, signedInClient } from "./localSupabase";

const { scenario, refs } = buildScenario();
const { member, editor } = refs.members;
const songId = scenario.songs[0].id;

let asMember: SupabaseClient;
let asEditor: SupabaseClient;
let asService: SupabaseClient;
let findingId: string;

beforeAll(async () => {
  [asMember, asEditor] = await Promise.all([member, editor].map((m) => signedInClient(m.auth.email)));
  asService = serviceClient();
  const { data, error } = await asService
    .from("song_audit_findings")
    .insert({
      song_id: songId,
      check_id: "rls_test",
      fingerprint: "deadbeef",
      reason: "RLS test finding",
      confidence: "high",
      severity: "low",
    })
    .select("id")
    .single();
  if (error) throw error;
  findingId = data.id;
});

afterAll(async () => {
  await asService.from("song_audit_findings").delete().eq("id", findingId);
});

const sees = async (client: SupabaseClient) => {
  const { data, error } = await client.from("song_audit_findings").select("id").eq("id", findingId);
  expect(error).toBeNull();
  return data!.length === 1;
};

describe("song_audit_findings: only song editors read the audit queue (migration 313)", () => {
  it("shows findings to song editors and hides them from members and signed-out visitors", async () => {
    expect(await sees(asEditor)).toBe(true);
    expect(await sees(asMember)).toBe(false);
    expect(await sees(anonClient())).toBe(false);
  });

  it("refuses writes from members and editors alike: they go through the audit script", async () => {
    const insert = await asEditor
      .from("song_audit_findings")
      .insert({ song_id: songId, check_id: "x", fingerprint: "ffffffff", reason: "x", confidence: "low", severity: "low" });
    expect(insert.error).not.toBeNull();
    const update = await asEditor.from("song_audit_findings").update({ status: "corrected" }).eq("id", findingId).select("id");
    expect(update.data ?? []).toEqual([]);
    const { data } = await asService.from("song_audit_findings").select("status").eq("id", findingId).single();
    expect(data!.status).toBe("open");
  });

  it("only stores known statuses and levels", async () => {
    const base = { song_id: songId, check_id: "rls_test", reason: "x", confidence: "high", severity: "low" };
    for (const bad of [
      { ...base, fingerprint: "00000001", status: "bogus" },
      { ...base, fingerprint: "00000002", confidence: "sure" },
    ]) {
      const { error } = await asService.from("song_audit_findings").insert(bad);
      expect(error?.code).toBe("23514");
    }
  });

  it("keeps one row per song, check, field and fingerprint", async () => {
    const dup = await asService
      .from("song_audit_findings")
      .insert({ song_id: songId, check_id: "rls_test", fingerprint: "deadbeef", reason: "again", confidence: "high", severity: "low" });
    expect(dup.error?.code).toBe("23505");
  });
});
