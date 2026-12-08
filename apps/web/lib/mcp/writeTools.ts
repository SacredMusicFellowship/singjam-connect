import type { SupabaseClient } from "@supabase/supabase-js";
import { canContributeToSet, canManageSet, canRemoveSetSong, fetchAllRows, isMusicalKey, jamPath, MUSICAL_KEYS, normalizeSetSongNote, PERSONAL_SONG_NOTES_MAX, SET_SONG_NOTE_MAX, setPath } from "@singjam/core";
import { answerJamInvite, joinJam, leaveJam } from "@/lib/jamAnswers";
import { createSet } from "@/lib/setCreate";
import { triggerFirstLineSearches } from "@/lib/triggerSongEnrichment";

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

async function setRole(admin: Db, setId: string, userId: string) {
  const [setRes, collabRes] = await Promise.all([
    admin.from("sets").select("id, short_code, name, owner_user_id").eq("id", setId).maybeSingle(),
    admin.from("set_collaborators").select("role").eq("set_id", setId).eq("user_id", userId).eq("status", "accepted").maybeSingle(),
  ]);
  if (setRes.error) fail("load the set", setRes.error);
  if (!setRes.data) return null;
  const isOwner = setRes.data.owner_user_id === userId;
  const role = (collabRes.data?.role as string | undefined) ?? null;
  if (!isOwner && !role) return null;
  return { set: setRes.data, isOwner, role };
}

const NO_SET = "No set with that id that the member can open. Use my_sets to find one.";

export async function createSetFor(admin: Db, userId: string, input: { name: string; description?: string; jam_id?: string }, siteUrl: string) {
  const result = await createSet(admin, userId, { name: input.name, description: input.description, jamId: input.jam_id });
  if ("error" in result) return { error: result.error };
  return { set_id: result.id, name: input.name.trim(), url: `${siteUrl}${setPath(result)}` };
}

export async function addSongsToSet(db: Db, admin: Db, userId: string, setId: string, songIds: string[], siteUrl: string) {
  const access = await setRole(admin, setId, userId);
  if (!access) return { error: NO_SET };
  if (!access.isOwner && !canContributeToSet(access.role)) return { error: "The member can only view this set, not add to it." };

  const unique = [...new Set(songIds)];
  const titles = await existingSongs(db, unique);
  const known = unique.filter((id) => titles.has(id));
  let added: string[] = [];
  if (known.length) {
    const { data: maxRow, error: maxError } = await admin
      .from("set_songs").select("position").eq("set_id", setId).order("position", { ascending: false }).limit(1).maybeSingle();
    if (maxError) fail("read the set", maxError);
    const start = maxRow ? maxRow.position + 1 : 0;
    // Songs already in the set are skipped (unique set_id, song_id).
    const { data, error } = await admin
      .from("set_songs")
      .upsert(known.map((song_id, i) => ({ set_id: setId, song_id, position: start + i, added_by_user_id: userId })), { onConflict: "set_id,song_id", ignoreDuplicates: true })
      .select("song_id");
    if (error) fail("add to the set", error);
    added = (data ?? []).map((r) => r.song_id as string);
    // As on the site: each song is searched at most once ever (firstLineSearch.ts).
    await triggerFirstLineSearches(admin, added);
  }
  return {
    set: access.set.name,
    added: added.map((id) => ({ song_id: id, title: titles.get(id) })),
    already_in_set: known.filter((id) => !added.includes(id)).map((id) => ({ song_id: id, title: titles.get(id) })),
    not_found: unique.filter((id) => !titles.has(id)).map((id) => ({ song_id: id, note: notOnSingJam(siteUrl) })),
    url: `${siteUrl}${setPath(access.set)}`,
  };
}

export async function removeSongFromSet(admin: Db, userId: string, setId: string, songId: string) {
  const access = await setRole(admin, setId, userId);
  if (!access) return { error: NO_SET };
  const { data: row, error } = await admin.from("set_songs").select("id, added_by_user_id").eq("set_id", setId).eq("song_id", songId).maybeSingle();
  if (error) fail("read the set", error);
  if (!row) return { error: "That song isn't in the set." };
  if (!canRemoveSetSong(access.isOwner, access.role, row.added_by_user_id, userId)) {
    return { error: "Only the set's owner and co-owners can remove songs other people added." };
  }
  const { error: deleteError } = await admin.from("set_songs").delete().eq("id", row.id);
  if (deleteError) fail("remove the song", deleteError);
  return { removed: songId, set: access.set.name };
}

// Leaders are left to the site: choosing one also marks the song "lead" in that person's repertoire.
export async function updateSetSong(
  admin: Db,
  userId: string,
  setId: string,
  songId: string,
  changes: { played?: boolean; key?: string | null; notes?: string | null },
) {
  if (changes.key != null && !isMusicalKey(changes.key)) {
    return { error: `"${changes.key}" isn't a key SingJam knows. Use one of ${MUSICAL_KEYS.join(", ")}, or null to clear it.` };
  }
  const updates: Record<string, unknown> = {};
  if (changes.played !== undefined) updates.played = changes.played;
  if (changes.key !== undefined) updates.key_note = changes.key;
  if (changes.notes !== undefined) {
    const notes = normalizeSetSongNote(changes.notes);
    if (notes === undefined) return { error: `Set notes can be at most ${SET_SONG_NOTE_MAX} characters.` };
    updates.notes = notes;
  }
  if (!Object.keys(updates).length) return { error: "Say what to change: played, key or notes." };

  const access = await setRole(admin, setId, userId);
  if (!access) return { error: NO_SET };
  if (!canManageSet(access.isOwner, access.role)) return { error: "Only the set's owner and co-owners can change a song's key, notes or played mark." };

  const { data, error } = await admin
    .from("set_songs")
    .update(updates)
    .eq("set_id", setId)
    .eq("song_id", songId)
    .select("song_id, key_note, notes, played, songs(title)")
    .maybeSingle();
  if (error) fail("change the set song", error);
  if (!data) return { error: "That song isn't in the set." };
  const row = data as unknown as { song_id: string; key_note: string | null; notes: string | null; played: boolean | null; songs: { title: string } | null };
  return { set: access.set.name, song_id: row.song_id, title: row.songs?.title ?? null, key: row.key_note, notes: row.notes, played: !!row.played };
}

export async function updateSet(admin: Db, userId: string, setId: string, input: { name?: string; description?: string | null }, siteUrl: string) {
  const access = await setRole(admin, setId, userId);
  if (!access) return { error: NO_SET };
  if (!canManageSet(access.isOwner, access.role)) return { error: "Only the set's owner and co-owners can rename it or change its description." };
  if (input.name === undefined && input.description === undefined) return { error: "Give a new name or description." };

  const changes: { name?: string; description?: string | null; updated_at: string } = { updated_at: new Date().toISOString() };
  if (input.name !== undefined) changes.name = input.name.trim();
  if (input.description !== undefined) changes.description = input.description?.trim() || null;
  const { data, error } = await admin.from("sets").update(changes).eq("id", setId).select("id, short_code, name, description").single();
  if (error) fail("save the set", error);
  return { set_id: data.id, name: data.name, description: data.description, url: `${siteUrl}${setPath(data)}` };
}

export async function reorderSet(admin: Db, userId: string, setId: string, songIds: string[]) {
  const access = await setRole(admin, setId, userId);
  if (!access) return { error: NO_SET };
  if (!canManageSet(access.isOwner, access.role)) return { error: "Only the set's owner and co-owners can reorder it." };

  const rows = await fetchAllRows<{ id: string; song_id: string }>((from, to) =>
    admin.from("set_songs").select("id, song_id").eq("set_id", setId).order("position").order("id").range(from, to),
  );
  const bySong = new Map(rows.map((r) => [r.song_id, r.id]));
  const listed = [...new Set(songIds)];
  const unknown = listed.filter((id) => !bySong.has(id));
  if (unknown.length) return { error: "Some of those songs aren't in the set.", not_in_set: unknown };
  // Songs left out keep their order, after the ones listed.
  const order = [...listed, ...rows.map((r) => r.song_id).filter((id) => !listed.includes(id))];
  const { error } = await admin.rpc("reorder_set_songs", {
    p_set_id: setId,
    p_order: order.map((songId, position) => ({ id: bySong.get(songId), position })),
  });
  if (error) fail("reorder the set", error);
  return { set: access.set.name, order: order };
}
