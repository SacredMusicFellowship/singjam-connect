import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { E2E_PASSWORD } from "../constants";
import { buildScenario } from "../scenario";
import { serviceClient, signedInClient } from "./localSupabase";

const { refs } = buildScenario();
const { admin } = refs.members;

// These tests change a member's role and name, so they use a member of their own: other
// test files run at the same time and rely on the scenario's members staying as they are.
const email = `privileges-${randomUUID().slice(0, 8)}@example.test`;
const displayName = "Privileges Tester";
let memberId: string;

let asMember: SupabaseClient;
let asAdmin: SupabaseClient;
let asService: SupabaseClient;

async function privileges(id: string) {
  const { data, error } = await asService.from("profiles").select("role, can_host_official, display_name").eq("id", id).single();
  if (error) throw error;
  return data;
}

beforeAll(async () => {
  asService = serviceClient();
  const { data, error } = await asService.auth.admin.createUser({ email, password: E2E_PASSWORD, email_confirm: true });
  if (error) throw error;
  memberId = data.user.id;
  const { error: profileError } = await asService.from("profiles").update({ display_name: displayName }).eq("id", memberId);
  if (profileError) throw profileError;
  [asMember, asAdmin] = await Promise.all([signedInClient(email), signedInClient(admin.auth.email)]);
});

afterAll(async () => {
  if (memberId) await asService.auth.admin.deleteUser(memberId);
});

describe("profiles: only the server changes a role (migration 273)", () => {
  it("starts as a plain member", async () => {
    expect(await privileges(memberId)).toEqual({ role: "member", can_host_official: false, display_name: displayName });
  });

  it("refuses a member making themselves an admin", async () => {
    const { error } = await asMember.from("profiles").update({ role: "admin" }).eq("id", memberId);
    expect(error?.message).toBe("Only an admin can change a role.");
    expect((await privileges(memberId)).role).toBe("member");
  });

  it("refuses a member making themselves an official-event host", async () => {
    const { error } = await asMember.from("profiles").update({ can_host_official: true }).eq("id", memberId);
    expect(error?.message).toBe("Only an admin can change a role.");
    expect((await privileges(memberId)).can_host_official).toBe(false);
  });

  it("refuses the role through an upsert of their own profile too", async () => {
    const { error } = await asMember.from("profiles").upsert({ id: memberId, display_name: displayName, role: "admin" });
    expect(error?.message).toMatch(/^Only an admin can/);
    expect((await privileges(memberId)).role).toBe("member");
  });

  it("refuses an admin changing a role with their own key, which goes through the admin route instead", async () => {
    const { error } = await asAdmin.from("profiles").update({ role: "member" }).eq("id", admin.profile.id);
    expect(error?.message).toBe("Only an admin can change a role.");
  });

  it("still lets a member edit the rest of their profile, by update or upsert", async () => {
    const { error } = await asMember.from("profiles").update({ display_name: "Renamed" }).eq("id", memberId);
    expect(error).toBeNull();
    const { error: upsertError } = await asMember.from("profiles").upsert({ id: memberId, display_name: displayName });
    expect(upsertError).toBeNull();
    expect((await privileges(memberId)).display_name).toBe(displayName);
  });

  it("refuses a member hiding themselves from other members' matches", async () => {
    const { error } = await asMember.from("profiles").update({ hidden_from_matches: true }).eq("id", memberId);
    expect(error?.message).toBe("Only an admin can change a role.");
  });

  it("still lets the server change a role, as the admin role route does", async () => {
    const { error } = await asService.from("profiles").update({ role: "song_editor" }).eq("id", memberId);
    expect(error).toBeNull();
    expect((await privileges(memberId)).role).toBe("song_editor");
  });
});
