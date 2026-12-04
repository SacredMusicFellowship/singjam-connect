import type { SupabaseClient } from "@supabase/supabase-js";
import { jamPath, setPath } from "@singjam/core";

// What each connector tool returns. Everything is read through the member's own token,
// so the database's access rules decide what they see, exactly as on the site.

const JAM_COLUMNS = "id, short_code, name, starts_at, ends_at, timezone, neighborhood, notes, visibility, capacity, host_user_id";
const UPCOMING_DAYS = 60;

type Db = SupabaseClient;

function fail(what: string, error: { message: string } | null): never {
  throw new Error(`Couldn't load ${what}: ${error?.message ?? "unknown error"}`);
}

export async function myUpcomingJams(db: Db, userId: string, siteUrl: string) {
  const [rsvps, cohosts, hosted] = await Promise.all([
    db.from("jam_rsvps").select("jam_id, status").eq("user_id", userId).in("status", ["attending", "waitlist"]),
    db.from("jam_cohosts").select("jam_id").eq("user_id", userId),
    db.from("jams").select("id").eq("host_user_id", userId),
  ]);
  if (rsvps.error) fail("your RSVPs", rsvps.error);
  if (cohosts.error) fail("the jams you co-host", cohosts.error);
  if (hosted.error) fail("the jams you host", hosted.error);

  const role = new Map<string, string>();
  for (const r of rsvps.data ?? []) role.set(r.jam_id, r.status === "waitlist" ? "waitlist" : "going");
  for (const c of cohosts.data ?? []) role.set(c.jam_id, "co-host");
  for (const h of hosted.data ?? []) role.set(h.id, "host");
  if (role.size === 0) return { jams: [] };

  const now = Date.now();
  const { data: jams, error } = await db
    .from("jams")
    .select(JAM_COLUMNS)
    .in("id", [...role.keys()])
    .gte("ends_at", new Date(now).toISOString())
    .lte("starts_at", new Date(now + UPCOMING_DAYS * 24 * 60 * 60 * 1000).toISOString())
    .order("starts_at")
    .order("id");
  if (error) fail("jams", error);
  if (!jams?.length) return { jams: [] };

  const ids = jams.map((j) => j.id);
  const [sets, going] = await Promise.all([
    db.from("sets").select("id, short_code, name, jam_id").in("jam_id", ids),
    db.from("jam_rsvps").select("jam_id").in("jam_id", ids).eq("status", "attending"),
  ]);
  if (sets.error) fail("sets", sets.error);
  if (going.error) fail("the going lists", going.error);

  return {
    jams: jams.map((j) => {
      const set = sets.data?.find((s) => s.jam_id === j.id);
      return {
        jam_id: j.id,
        name: j.name,
        your_role: role.get(j.id),
        starts_at: j.starts_at,
        ends_at: j.ends_at,
        time_zone: j.timezone,
        neighborhood: j.neighborhood,
        notes: j.notes,
        going_count: (going.data ?? []).filter((g) => g.jam_id === j.id).length,
        capacity: j.capacity,
        url: `${siteUrl}${jamPath(j)}`,
        set: set ? { set_id: set.id, name: set.name, url: `${siteUrl}${setPath(set)}` } : null,
      };
    }),
  };
}

export async function myRepertoire(db: Db, siteUrl: string) {
  const { data, error } = await db.rpc("my_repertoire");
  if (error) fail("your repertoire", error);
  type Row = {
    title: string; slug: string | null; song_id: string; byline: string | null; display_artist: string | null; confidence: string | null; key_note: string | null;
    genres: string[] | null; vibe: string | null; tonality: string | null; meter: string | null; themes: string[] | null; languages: string[] | null; year: number | null;
  };
  const songs = ((data ?? []) as Row[])
    .map((s) => ({
      title: s.title,
      by: s.byline ?? s.display_artist,
      confidence: s.confidence,
      your_key: s.key_note,
      genres: s.genres ?? [],
      vibe: s.vibe,
      tonality: s.tonality,
      meter: s.meter,
      themes: s.themes ?? [],
      languages: s.languages ?? [],
      year: s.year,
      url: `${siteUrl}/songs/${s.slug ?? s.song_id}`,
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
  return { count: songs.length, songs };
}

export async function getSet(db: Db, setId: string, siteUrl: string) {
  const { data: set, error } = await db.from("sets").select("id, short_code, name, description, jam_id").eq("id", setId).maybeSingle();
  if (error) fail("the set", error);
  if (!set) return { error: "No set with that id that you can see." };
  const { data: rows, error: songsError } = await db
    .from("set_songs")
    .select("position, key_note, notes, played, song_id, songs(title, slug, display_artist)")
    .eq("set_id", setId)
    .order("position")
    .order("id");
  if (songsError) fail("the set's songs", songsError);
  type SetRow = { position: number; key_note: string | null; notes: string | null; played: boolean | null; song_id: string; songs: { title: string; slug: string | null; display_artist: string | null } | null };
  return {
    name: set.name,
    description: set.description,
    url: `${siteUrl}${setPath(set)}`,
    songs: ((rows ?? []) as unknown as SetRow[]).map((r) => ({
      title: r.songs?.title ?? null,
      by: r.songs?.display_artist ?? null,
      key: r.key_note,
      notes: r.notes,
      played: !!r.played,
      url: `${siteUrl}/songs/${r.songs?.slug ?? r.song_id}`,
    })),
  };
}

export async function searchSongs(db: Db, query: string, limit: number, siteUrl: string) {
  const { data, error } = await db.rpc("search_songs", { q: query, limit_n: limit });
  if (error) fail("songs", error);
  type Row = { song_id: string; title: string; slug: string | null; byline: string | null; display_artist: string | null; year: number | null; genres: string[] | null; languages: string[] | null; vibe: string | null; tonality: string | null };
  return {
    songs: ((data ?? []) as Row[]).map((s) => ({
      title: s.title,
      by: s.byline ?? s.display_artist,
      year: s.year,
      genres: s.genres ?? [],
      languages: s.languages ?? [],
      vibe: s.vibe,
      tonality: s.tonality,
      url: `${siteUrl}/songs/${s.slug ?? s.song_id}`,
    })),
  };
}

export async function whoKnowsSongsForJam(db: Db, jamId: string, limit: number, siteUrl: string) {
  const { data, error } = await db.rpc("jam_song_knowers", { jam_id_param: jamId, limit_n: limit });
  if (error) fail("who knows which songs", error);
  type Row = {
    song_id: string; slug: string | null; title: string; display_artist: string | null; knowers: number;
    leaders: string[]; supporters: string[]; you_know: boolean; you_lead: boolean; in_set: boolean;
  };
  const rows = (data ?? []) as Row[];
  if (!rows.length) return { songs: [], note: "No songs found: either nobody going has songs in their repertoire yet, or this isn't a jam you can see." };
  return {
    songs: rows.map((r) => ({
      title: r.title,
      by: r.display_artist,
      people_who_know_it: r.knowers,
      can_lead: r.leaders,
      can_support: r.supporters,
      you_know_it: r.you_know,
      you_lead_it: r.you_lead,
      already_in_set: r.in_set,
      url: `${siteUrl}/songs/${r.slug ?? r.song_id}`,
    })),
  };
}
