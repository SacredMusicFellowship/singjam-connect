import type { SupabaseClient } from "@supabase/supabase-js";
import { isMusicalKey, jamPath, PERSONAL_SONG_NOTES_MAX } from "@singjam/core";
import { answerJamInvite, joinJam, leaveJam } from "@/lib/jamAnswers";

// What the connector may change. Connector tokens can't write to the database at all
// (migration 274), so each change is made here with the admin client, for the signed-in
// member only, after reading through their own token what they're allowed to see.
// Songs are never created: every tool takes songs that are already on SingJam.

type Db = SupabaseClient;
export type Confidence = "lead" | "support" | "learn";
export const MAX_SONGS_PER_CALL = 25;

function fail(what: string, error: { message: string } | null): never {
  throw new Error(`Couldn't ${what}: ${error?.message ?? "unknown error"}`);
}

function notOnSingJam(siteUrl: string) {
  return `Not on SingJam. The connector can't add new songs to SingJam; the member can add one at ${siteUrl}/search.`;
}

async function existingSongs(db: Db, songIds: string[]) {
  const { data, error } = await db.from("songs").select("id, title").in("id", songIds);
  if (error) fail("look up the songs", error);
  return new Map((data ?? []).map((s) => [s.id as string, s.title as string]));
}

export async function saveToRepertoire(
  db: Db,
  admin: Db,
  userId: string,
  songs: { song_id: string; confidence: Confidence; key?: string | null }[],
  siteUrl: string,
) {
  const badKey = songs.find((s) => s.key != null && !isMusicalKey(s.key));
  if (badKey) return { error: `"${badKey.key}" isn't a key SingJam knows. Use one of A, Bb, B, C, C#, Db, D, Eb, E, F, F#, Gb, G, G#, Ab.` };

  const titles = await existingSongs(db, songs.map((s) => s.song_id));
  const known = songs.filter((s) => titles.has(s.song_id));
  if (known.length) {
    const now = new Date().toISOString();
    const rows = known.map((s) => ({
      user_id: userId,
      song_id: s.song_id,
      confidence: s.confidence,
      updated_at: now,
      ...(s.key !== undefined ? { key_note: s.key } : {}),
    }));
    // Rows with and without a key go separately, so leaving out the key keeps the one saved.
    for (const batch of [rows.filter((r) => "key_note" in r), rows.filter((r) => !("key_note" in r))]) {
      if (!batch.length) continue;
      const { error } = await admin.from("user_songs").upsert(batch, { onConflict: "user_id,song_id" });
      if (error) fail("save to your repertoire", error);
    }
  }
  return {
    saved: known.map((s) => ({ song_id: s.song_id, title: titles.get(s.song_id), confidence: s.confidence, ...(s.key !== undefined ? { key: s.key } : {}) })),
    not_found: songs.filter((s) => !titles.has(s.song_id)).map((s) => ({ song_id: s.song_id, note: notOnSingJam(siteUrl) })),
  };
}

export async function removeFromRepertoire(admin: Db, userId: string, songIds: string[]) {
  const { data, error } = await admin
    .from("user_songs")
    .delete()
    .eq("user_id", userId)
    .in("song_id", songIds)
    .select("song_id, songs(title)");
  if (error) fail("remove from your repertoire", error);
  const removed = (data ?? []) as unknown as { song_id: string; songs: { title: string } | null }[];
  const removedIds = new Set(removed.map((r) => r.song_id));
  return {
    removed: removed.map((r) => ({ song_id: r.song_id, title: r.songs?.title ?? null })),
    not_in_repertoire: songIds.filter((id) => !removedIds.has(id)),
  };
}

export async function setSongNotes(db: Db, admin: Db, userId: string, songId: string, notes: string) {
  const { data: mine, error } = await db.from("user_songs").select("song_id").eq("user_id", userId).eq("song_id", songId).maybeSingle();
  if (error) fail("check your repertoire", error);
  if (!mine) return { error: "That song isn't in the member's repertoire. Notes go on songs in their repertoire: add it first." };

  const text = notes.trim();
  if (text.length > PERSONAL_SONG_NOTES_MAX) return { error: `Notes can be at most ${PERSONAL_SONG_NOTES_MAX} characters.` };
  const result = text
    ? await admin.from("user_song_notes").upsert({ user_id: userId, song_id: songId, notes: text, updated_at: new Date().toISOString() })
    : await admin.from("user_song_notes").delete().eq("user_id", userId).eq("song_id", songId);
  if (result.error) fail("save your notes", result.error);
  return { song_id: songId, notes: text || null };
}

export async function setJamRsvp(db: Db, admin: Db, userId: string, jamId: string, going: boolean, siteUrl: string) {
  // Read through the member's own token: a jam they can't open is a jam that doesn't exist.
  const { data: jam, error } = await db
    .from("jams")
    .select("id, short_code, name, visibility, tickets_url, host_user_id, ends_at, starts_at")
    .eq("id", jamId)
    .maybeSingle();
  if (error) fail("load the jam", error);
  if (!jam) return { error: "No jam with that id that the member can see." };
  const url = `${siteUrl}${jamPath(jam)}`;

  if (jam.host_user_id === userId) return { error: "The member is hosting this jam.", url };
  if (new Date(jam.ends_at ?? jam.starts_at).getTime() < Date.now()) return { error: "This jam has already happened.", url };
  if (going && (jam.visibility === "official" || jam.tickets_url)) {
    return { needs_ticket: true, note: "This event takes tickets, so the connector can't RSVP. The member can get a ticket on the event page.", url: jam.tickets_url ?? url };
  }

  if (going) {
    const result = await joinJam(admin, jam.id, userId);
    if ("error" in result) return { error: result.error, url };
    return { jam: jam.name, status: result.status === "waitlist" ? "waitlist" : "going", waitlist_position: result.waitlistPosition, url };
  }
  const result = await leaveJam(admin, jam.id, userId);
  if ("error" in result) return { error: result.httpStatus === 404 ? "The member hadn't RSVPed to this jam." : result.error, url };
  return { jam: jam.name, status: "not going", url };
}

export async function myJamInvites(admin: Db, userId: string, siteUrl: string) {
  const { data, error } = await admin
    .from("jam_invites")
    .select("jam_id, invited_by, jams(id, short_code, name, starts_at, ends_at, timezone, neighborhood), inviter:profiles!jam_invites_invited_by_fkey(display_name, last_name, username)")
    .eq("invited_user_id", userId)
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .order("id");
  if (error) fail("load your invites", error);
  const now = Date.now();
  type Row = {
    jam_id: string;
    jams: { id: string; short_code: string | null; name: string; starts_at: string; ends_at: string | null; timezone: string | null; neighborhood: string | null } | null;
    inviter: { display_name: string | null; last_name: string | null; username: string | null } | null;
  };
  return {
    invites: ((data ?? []) as unknown as Row[])
      .filter((r) => r.jams && new Date(r.jams.ends_at ?? r.jams.starts_at).getTime() >= now)
      .map((r) => ({
        jam_id: r.jam_id,
        name: r.jams!.name,
        starts_at: r.jams!.starts_at,
        ends_at: r.jams!.ends_at,
        time_zone: r.jams!.timezone,
        neighborhood: r.jams!.neighborhood,
        invited_by: [r.inviter?.display_name, r.inviter?.last_name].filter(Boolean).join(" ") || r.inviter?.username || null,
        url: `${siteUrl}${jamPath(r.jams!)}`,
      })),
  };
}

export async function respondToJamInvite(admin: Db, userId: string, jamId: string, accept: boolean) {
  const result = await answerJamInvite(admin, jamId, userId, accept ? "accepted" : "declined");
  if ("error" in result) return { error: result.httpStatus === 404 ? "The member has no invite to that jam." : result.error };
  return { answer: accept ? "accepted" : "declined", ...(accept ? { status: result.rsvpStatus === "waitlist" ? "waitlist" : "going" } : {}) };
}
