import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { E2E_PASSWORD } from "../constants";
import { buildScenario } from "../scenario";
import { anonClient, deleteRows, serviceClient, signedInClient } from "./localSupabase";

const { scenario, refs } = buildScenario();
const { host, member, newcomer } = refs.members;
const { officialNext, privateUpcoming, communityUpcoming } = refs.jams;

let asHost: SupabaseClient;
let asMember: SupabaseClient;
let asNewcomer: SupabaseClient;
let asService: SupabaseClient;

beforeAll(async () => {
  [asHost, asMember, asNewcomer] = await Promise.all(
    [host, member, newcomer].map((m) => signedInClient(m.auth.email)),
  );
  asService = serviceClient();
});

// Tests that change a member's profile, settings or repertoire use members and songs of
// this file's own: other test files run at the same time and rely on the scenario's
// members and songs staying as they are.
const throwaways: string[] = [];
const throwawaySongs: string[] = [];
async function throwawaySong() {
  const id = randomUUID();
  const { error } = await asService.from("songs").insert({ id, title: "Matches Test Song", slug: `matches-test-${id}` });
  if (error) throw error;
  throwawaySongs.push(id);
  return id;
}
async function throwawayMember() {
  const email = `rls-${randomUUID().slice(0, 8)}@example.test`;
  const { data, error } = await asService.auth.admin.createUser({ email, password: E2E_PASSWORD, email_confirm: true });
  if (error) throw error;
  throwaways.push(data.user.id);
  return { id: data.user.id, client: await signedInClient(email) };
}

afterAll(async () => {
  for (const id of throwaways) await asService.auth.admin.deleteUser(id);
  if (throwawaySongs.length) await deleteRows(asService, "songs", throwawaySongs);
});

async function jamName(id: string) {
  const { data, error } = await asService.from("jams").select("name").eq("id", id).single();
  if (error) throw error;
  return data.name;
}

describe("jams: only the host can change a jam", () => {
  it("lets the host update their own jam", async () => {
    const { data, error } = await asHost.from("jams").update({ name: officialNext.name }).eq("id", officialNext.id).select("id");
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it("ignores an update from a member who isn't the host", async () => {
    const { data, error } = await asMember.from("jams").update({ name: "Hijacked" }).eq("id", officialNext.id).select("id");
    expect(error).toBeNull();
    expect(data).toEqual([]);
    expect(await jamName(officialNext.id)).toBe(officialNext.name);
  });

  it("ignores a delete from a member who isn't the host", async () => {
    const { data, error } = await asMember.from("jams").delete().eq("id", officialNext.id).select("id");
    expect(error).toBeNull();
    expect(data).toEqual([]);
    expect(await jamName(officialNext.id)).toBe(officialNext.name);
  });
});

describe("jam_invites: an invitee sees only their own invite", () => {
  const privateInvites = scenario.jamInvites.filter((i) => i.jam_id === privateUpcoming.id);

  it("shows the member just their invite, not the other guests'", async () => {
    const { data, error } = await asMember.from("jam_invites").select("id, invited_user_id");
    expect(error).toBeNull();
    expect(data!.length).toBeGreaterThan(0);
    expect(data!.every((row) => row.invited_user_id === member.profile.id)).toBe(true);
    expect(privateInvites.length).toBeGreaterThan(1);
  });

  it("shows the host every invite on their jam", async () => {
    const { data, error } = await asHost.from("jam_invites").select("id").eq("jam_id", privateUpcoming.id);
    expect(error).toBeNull();
    expect(data!.map((r) => r.id).sort()).toEqual(privateInvites.map((i) => i.id).sort());
  });
});

describe("jams: a private jam is hidden from strangers", () => {
  const visible = async (client: SupabaseClient, id: string) => {
    const { data, error } = await client.from("jams").select("id").eq("id", id);
    expect(error).toBeNull();
    return data!.length === 1;
  };

  it("hides it from a signed-in member with no invite", async () => {
    expect(await visible(asNewcomer, privateUpcoming.id)).toBe(false);
    expect(await visible(asNewcomer, communityUpcoming.id)).toBe(true);
  });

  it("hides it from signed-out visitors", async () => {
    expect(await visible(anonClient(), privateUpcoming.id)).toBe(false);
  });

  it("shows it to the host and to an invited member", async () => {
    expect(await visible(asHost, privateUpcoming.id)).toBe(true);
    expect(await visible(asMember, privateUpcoming.id)).toBe(true);
  });
});

describe("jam_song_knowers: who knows which songs follows the same rule as the jam", () => {
  it("answers the host of a private jam", async () => {
    const { data, error } = await asHost.rpc("jam_song_knowers", { jam_id_param: privateUpcoming.id });
    expect(error).toBeNull();
    expect(data!.length).toBeGreaterThan(0);
  });

  it("tells a member with no invite nothing about a private jam", async () => {
    const { data, error } = await asNewcomer.rpc("jam_song_knowers", { jam_id_param: privateUpcoming.id });
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("refuses signed-out visitors", async () => {
    const { error } = await anonClient().rpc("jam_song_knowers", { jam_id_param: communityUpcoming.id });
    expect(error).not.toBeNull();
  });

  it("tells an invited member who hasn't said they're going which songs they know", async () => {
    const invite = scenario.jamInvites.find((i) => i.jam_id === privateUpcoming.id && i.status === "pending")!;
    const invitee = scenario.authUsers.find((u) => u.id === invite.invited_user_id)!;
    const theirs = new Map(scenario.userSongs.filter((us) => us.user_id === invitee.id).map((us) => [us.song_id, us.confidence]));
    const asInvitee = await signedInClient(invitee.email);
    const { data, error } = await asInvitee.rpc("jam_song_knowers", { jam_id_param: privateUpcoming.id, limit_n: 200 });
    expect(error).toBeNull();
    expect(data!.some((r: { you_know: boolean }) => r.you_know)).toBe(true);
    for (const r of data as { song_id: string; you_know: boolean; you_lead: boolean }[]) {
      const confidence = theirs.get(r.song_id);
      expect(r.you_know, r.song_id).toBe(confidence === "lead" || confidence === "support");
      expect(r.you_lead, r.song_id).toBe(confidence === "lead");
    }
  });

  it("names people by first and last name", async () => {
    const { data, error } = await asNewcomer.rpc("jam_song_knowers", { jam_id_param: communityUpcoming.id, limit_n: 200 });
    expect(error).toBeNull();
    const names = (data as { leaders: string[]; supporters: string[] }[]).flatMap((r) => [...r.leaders, ...r.supporters]);
    expect(names).toContain(`${host.profile.display_name} ${host.profile.last_name}`);
  });
});

describe("suggest_songs_for_user: a member gets only their own suggestions", () => {
  it("answers for the signed-in member's own id", async () => {
    const { data, error } = await asMember.rpc("suggest_songs_for_user", { p_user_id: member.profile.id, p_limit: 5 });
    expect(error).toBeNull();
    expect(data!.length).toBeGreaterThan(0);
  });

  it("returns nothing for someone else's id", async () => {
    const { data, error } = await asNewcomer.rpc("suggest_songs_for_user", { p_user_id: member.profile.id, p_limit: 5 });
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("refuses signed-out visitors", async () => {
    const { error } = await anonClient().rpc("suggest_songs_for_user", { p_user_id: member.profile.id, p_limit: 5 });
    expect(error).not.toBeNull();
  });
});

describe("match_jammers: a member gets only their own matches", () => {
  it("answers for the signed-in member's own id", async () => {
    const { data, error } = await asMember.rpc("match_jammers", { for_user_id: member.profile.id, limit_n: 5 });
    expect(error).toBeNull();
    expect(data!.length).toBeGreaterThan(0);
  });

  it("returns nothing for someone else's id", async () => {
    const { data, error } = await asNewcomer.rpc("match_jammers", { for_user_id: member.profile.id, limit_n: 5 });
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("refuses signed-out visitors", async () => {
    const { error } = await anonClient().rpc("match_jammers", { for_user_id: member.profile.id, limit_n: 5 });
    expect(error).not.toBeNull();
  });

  it("leaves out an account the server hid from matches, which still sees its own", async () => {
    const [seeker, hiddenOne, shared] = await Promise.all([throwawayMember(), throwawayMember(), throwawaySong()]);
    const { error } = await asService.from("user_songs").insert([
      { user_id: seeker.id, song_id: shared, confidence: "lead" },
      { user_id: hiddenOne.id, song_id: shared, confidence: "lead" },
    ]);
    expect(error).toBeNull();
    const matches = async (who: { id: string; client: SupabaseClient }) =>
      ((await who.client.rpc("match_jammers", { for_user_id: who.id, limit_n: 200 })).data as { user_id: string }[]).map((m) => m.user_id);
    expect(await matches(seeker)).toContain(hiddenOne.id);
    await asService.from("profiles").update({ hidden_from_matches: true }).eq("id", hiddenOne.id);
    expect(await matches(seeker)).not.toContain(hiddenOne.id);
    expect(await matches(hiddenOne)).toContain(seeker.id);
  });
});

describe("notification_preferences: a member sees and changes only their own switches", () => {
  const prefs = (client: SupabaseClient, userId: string) =>
    client.from("notification_preferences").select("user_id, jams_email").eq("user_id", userId);

  it("lets a member save their own switches and hides them from everyone else", async () => {
    const own = await throwawayMember();
    const saved = await own.client
      .from("notification_preferences")
      .upsert({ user_id: own.id, jams_email: false }, { onConflict: "user_id" })
      .select("user_id");
    expect(saved.error).toBeNull();
    expect((await prefs(own.client, own.id)).data).toEqual([{ user_id: own.id, jams_email: false }]);
    expect((await prefs(asHost, own.id)).data).toEqual([]);
    expect((await prefs(anonClient(), own.id)).data ?? []).toEqual([]);
  });

  it("refuses a row written for another member", async () => {
    const { error } = await asNewcomer.from("notification_preferences").insert({ user_id: host.profile.id, jams_email: false });
    expect(error).not.toBeNull();
    expect((await asService.from("notification_preferences").select("user_id").eq("user_id", host.profile.id)).data).toEqual([]);
  });
});

describe("profiles: signed-out visitors see only what public jam pages show", () => {
  it("lets a visitor read a member's name, photo, voice and instruments", async () => {
    const { data, error } = await anonClient()
      .from("profiles")
      .select("id, display_name, last_name, username, avatar_url, singing_voice, instrument_levels")
      .eq("id", member.profile.id);
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it("refuses a visitor the member's neighborhood and favorite genres", async () => {
    for (const column of ["neighborhood", "favorite_genres", "created_at"]) {
      const { error } = await anonClient().from("profiles").select(column).eq("id", member.profile.id);
      expect(error, column).not.toBeNull();
    }
  });

  it("still lets a signed-in member read them", async () => {
    const { data, error } = await asNewcomer.from("profiles").select("neighborhood, favorite_genres").eq("id", member.profile.id);
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });
});
