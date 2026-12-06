import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildScenario } from "../scenario";
import { serviceClient, signedInClient } from "./localSupabase";

const { refs } = buildScenario();
const { member, admin } = refs.members;

let asMember: SupabaseClient;
let asAdmin: SupabaseClient;
let asService: SupabaseClient;

async function privileges(id: string) {
  const { data, error } = await asService.from("profiles").select("role, can_host_official, display_name").eq("id", id).single();
  if (error) throw error;
  return data;
}

beforeAll(async () => {
  [asMember, asAdmin] = await Promise.all([signedInClient(member.auth.email), signedInClient(admin.auth.email)]);
  asService = serviceClient();
});

afterAll(async () => {
  await asService.from("profiles").update({ role: member.profile.role, can_host_official: member.profile.can_host_official, display_name: member.profile.display_name, hidden_from_matches: false }).eq("id", member.profile.id);
});

describe("profiles: only the server changes a role (migration 273)", () => {
  it("refuses a member making themselves an admin", async () => {
    const { error } = await asMember.from("profiles").update({ role: "admin" }).eq("id", member.profile.id);
    expect(error?.message).toBe("Only an admin can change a role.");
    expect((await privileges(member.profile.id)).role).toBe(member.profile.role);
  });

  it("refuses a member making themselves an official-event host", async () => {
    const { error } = await asMember.from("profiles").update({ can_host_official: true }).eq("id", member.profile.id);
    expect(error?.message).toBe("Only an admin can change a role.");
    expect((await privileges(member.profile.id)).can_host_official).toBe(false);
  });

  it("refuses the role through an upsert of their own profile too", async () => {
    const { error } = await asMember.from("profiles").upsert({ id: member.profile.id, display_name: member.profile.display_name, role: "admin" });
    expect(error?.message).toMatch(/^Only an admin can/);
    expect((await privileges(member.profile.id)).role).toBe(member.profile.role);
  });

  it("refuses an admin changing a role with their own key, which goes through the admin route instead", async () => {
    const { error } = await asAdmin.from("profiles").update({ role: "member" }).eq("id", admin.profile.id);
    expect(error?.message).toBe("Only an admin can change a role.");
  });

  it("still lets a member edit the rest of their profile, by update or upsert", async () => {
    const { error } = await asMember.from("profiles").update({ display_name: "Renamed" }).eq("id", member.profile.id);
    expect(error).toBeNull();
    const { error: upsertError } = await asMember.from("profiles").upsert({ id: member.profile.id, display_name: member.profile.display_name });
    expect(upsertError).toBeNull();
    expect((await privileges(member.profile.id)).display_name).toBe(member.profile.display_name);
  });

  it("refuses a member hiding themselves from other members' matches", async () => {
    const { error } = await asMember.from("profiles").update({ hidden_from_matches: true }).eq("id", member.profile.id);
    expect(error?.message).toBe("Only an admin can change a role.");
  });

  it("still lets the server change a role, as the admin role route does", async () => {
    const { error } = await asService.from("profiles").update({ role: "song_editor" }).eq("id", member.profile.id);
    expect(error).toBeNull();
    expect((await privileges(member.profile.id)).role).toBe("song_editor");
  });
});
