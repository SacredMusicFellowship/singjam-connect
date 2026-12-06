import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAllRows, jamPath, setPath } from "@singjam/core";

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
      song_id: s.song_id,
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
      song_id: r.song_id,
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
      song_id: s.song_id,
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
      song_id: r.song_id,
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

type Person = { display_name: string | null; last_name: string | null; username: string | null } | null;
const personName = (p: Person) => [p?.display_name, p?.last_name].filter(Boolean).join(" ") || p?.username || null;

export async function mySets(db: Db, userId: string, siteUrl: string) {
  const [owned, shared] = await Promise.all([
    fetchAllRows<any>((from, to) =>
      db.from("sets").select("id, short_code, name, description, created_at, link_sharing, jam:jams(id, name, starts_at)")
        .eq("owner_user_id", userId).order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, to),
    ),
    fetchAllRows<any>((from, to) =>
      db.from("set_collaborators")
        .select("role, sets(id, short_code, name, description, created_at, link_sharing, owner_user_id, jam:jams(id, name, starts_at), profiles!owner_user_id(display_name, last_name, username))")
        .eq("user_id", userId).eq("status", "accepted").order("set_id").order("id").range(from, to),
    ),
  ]);
  const shape = (s: any, role: string) => ({
    set_id: s.id,
    name: s.name,
    description: s.description,
    your_role: role,
    owner: role === "owner" ? null : personName(s.profiles),
    sharing: s.link_sharing,
    jam: s.jam ? { jam_id: s.jam.id, name: s.jam.name, starts_at: s.jam.starts_at } : null,
    created_at: s.created_at,
    url: `${siteUrl}${setPath(s)}`,
  });
  const ownedIds = new Set(owned.map((s) => s.id));
  const sets = [
    ...owned.map((s) => shape(s, "owner")),
    ...shared.filter((r) => r.sets && r.sets.owner_user_id !== userId && !ownedIds.has(r.sets.id)).map((r) => shape(r.sets, r.role)),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.set_id.localeCompare(a.set_id));
  return { count: sets.length, sets };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getSong(db: Db, userId: string, song: string, siteUrl: string) {
  let songId: string | null = UUID.test(song) ? song : null;
  if (!songId) {
    const slug = song.replace(/^.*\/songs\//, "").replace(/[?#].*$/, "").replace(/\/$/, "");
    const { data, error } = await db.rpc("resolve_song_slug", { p_slug: slug });
    if (error) fail("the song", error);
    songId = (data as string | null) ?? null;
  }
  if (!songId) return { error: "No song with that id or address. Use search_songs to find it." };
  const [songRes, cards, tags, popularity, mine, notes] = await Promise.all([
    db.from("songs")
      .select("id, slug, title, first_line, display_artist, year, year_written, tonality, meter, vibe, notes, chord_chart_url, genius_url, score_url, translation_url")
      .eq("id", songId).maybeSingle(),
    db.rpc("song_cards", { p_song_ids: [songId] }),
    db.rpc("song_tag_arrays", { p_song_ids: [songId] }),
    db.rpc("song_popularity_for", { p_song_ids: [songId] }),
    db.from("user_songs").select("confidence, key_note").eq("user_id", userId).eq("song_id", songId).maybeSingle(),
    db.from("user_song_notes").select("notes").eq("user_id", userId).eq("song_id", songId).maybeSingle(),
  ]);
  if (songRes.error) fail("the song", songRes.error);
  if (!songRes.data) return { error: "No song with that id or address. Use search_songs to find it." };
  for (const [what, r] of [["the song's credits", cards], ["the song's tags", tags], ["how many know the song", popularity], ["your repertoire", mine], ["your notes", notes]] as const) {
    if (r.error) fail(what, r.error);
  }
  const s = songRes.data;
  const card = ((cards.data ?? []) as any[])[0] ?? {};
  const tag = ((tags.data ?? []) as any[])[0] ?? {};
  return {
    song_id: s.id,
    title: s.title,
    by: card.byline ?? s.display_artist,
    composers: card.composers ?? [],
    recording_artists: ((card.recording_artists ?? []) as any[]).map((a) => (typeof a === "string" ? a : a?.name)).filter(Boolean),
    first_line: s.first_line,
    year: s.year,
    year_written: s.year_written,
    tonality: s.tonality,
    meter: s.meter,
    vibe: s.vibe,
    genres: tag.genres ?? [],
    languages: tag.languages ?? [],
    themes: tag.themes ?? [],
    cultures: tag.cultures ?? [],
    forms: tag.forms ?? [],
    occasions: tag.occasions ?? [],
    communities: tag.communities ?? [],
    notes: s.notes,
    members_who_know_it: Number(((popularity.data ?? []) as any[])[0]?.user_count ?? 0),
    in_your_repertoire: !!mine.data,
    your_confidence: mine.data?.confidence ?? null,
    your_key: mine.data?.key_note ?? null,
    your_notes: notes.data?.notes ?? null,
    links: {
      youtube: card.youtube_id ? `https://www.youtube.com/watch?v=${card.youtube_id}` : null,
      spotify: card.spotify_track_id ? `https://open.spotify.com/track/${card.spotify_track_id}` : null,
      chord_chart: s.chord_chart_url,
      lyrics: s.genius_url,
      score: s.score_url,
      translation: s.translation_url,
    },
    url: `${siteUrl}/songs/${s.slug ?? s.id}`,
  };
}

export async function upcomingPublicJams(db: Db, userId: string, days: number, siteUrl: string) {
  const now = Date.now();
  const jams = await fetchAllRows<any>((from, to) =>
    db.from("jams")
      .select("id, short_code, name, starts_at, ends_at, timezone, neighborhood, visibility, capacity, tickets_url, host:profiles!jams_host_user_id_fkey(display_name, last_name, username)")
      .in("visibility", ["official", "community"])
      .gte("ends_at", new Date(now).toISOString())
      .lte("starts_at", new Date(now + days * 24 * 60 * 60 * 1000).toISOString())
      .order("starts_at").order("id").range(from, to),
  );
  if (!jams.length) return { jams: [] };
  const ids = jams.map((j) => j.id);
  const officialIds = jams.filter((j) => j.visibility === "official").map((j) => j.id);
  const [going, mine, tiers] = await Promise.all([
    fetchAllRows<any>((from, to) => db.from("jam_rsvps").select("jam_id, id").in("jam_id", ids).eq("status", "attending").order("id").range(from, to)),
    db.from("jam_rsvps").select("jam_id, status").eq("user_id", userId).in("jam_id", ids),
    officialIds.length ? db.rpc("jam_ticket_tiers", { jam_ids: officialIds }) : Promise.resolve({ data: [], error: null }),
  ]);
  if (mine.error) fail("your RSVPs", mine.error);
  if (tiers.error) fail("ticket prices", tiers.error);
  const goingCount = new Map<string, number>();
  for (const g of going) goingCount.set(g.jam_id, (goingCount.get(g.jam_id) ?? 0) + 1);
  const myStatus = new Map((mine.data ?? []).map((r: any) => [r.jam_id, r.status]));
  type Tier = { jam_id: string; price_cents: number; currency: string };
  const tiersFor = (id: string) => ((tiers.data ?? []) as Tier[]).filter((t) => t.jam_id === id);
  return {
    jams: jams.map((j) => {
      const jt = tiersFor(j.id);
      const ticketed = jt.length > 0 || !!j.tickets_url;
      const lowest = jt.length ? jt.reduce((a, b) => (b.price_cents < a.price_cents ? b : a)) : null;
      return {
        jam_id: j.id,
        name: j.name,
        kind: j.visibility === "official" ? "official event" : "community jam",
        host: j.visibility === "official" ? null : personName(j.host),
        starts_at: j.starts_at,
        ends_at: j.ends_at,
        time_zone: j.timezone,
        neighborhood: j.neighborhood,
        going_count: goingCount.get(j.id) ?? 0,
        capacity: j.capacity,
        ticketed,
        tickets_from: lowest ? { amount: lowest.price_cents / 100, currency: lowest.currency } : null,
        your_rsvp: myStatus.get(j.id) ?? null,
        url: `${siteUrl}${jamPath(j)}`,
      };
    }),
  };
}

export async function suggestSongs(db: Db, userId: string, limit: number, offset: number, siteUrl: string) {
  const { data, error } = await db.rpc("suggest_songs_for_user", { p_user_id: userId, p_limit: limit, p_offset: offset });
  if (error) fail("suggestions", error);
  type Row = { song_id: string; title: string; slug: string | null; byline: string | null; display_artist: string | null; genres: string[] | null; languages: string[] | null; year: number | null; popularity: number | null };
  return {
    songs: ((data ?? []) as Row[]).map((s) => ({
      song_id: s.song_id,
      title: s.title,
      by: s.byline ?? s.display_artist,
      year: s.year,
      genres: s.genres ?? [],
      languages: s.languages ?? [],
      members_who_know_it: Number(s.popularity ?? 0),
      url: `${siteUrl}/songs/${s.slug ?? s.song_id}`,
    })),
  };
}

// The same matches as the site's Find jammers page (/friends), with the same details.
export async function findMusicianMatches(db: Db, userId: string, limit: number, siteUrl: string) {
  const { data, error } = await db.rpc("match_jammers", { for_user_id: userId, limit_n: limit });
  if (error) fail("your matches", error);
  type Row = {
    user_id: string;
    display_name: string | null;
    last_name: string | null;
    username: string | null;
    neighborhood: string | null;
    singing_voice: string | null;
    instrument_levels: Record<string, string> | null;
    shared_count: number;
    top_shared: string[] | null;
    shared_genres: string[] | null;
  };
  return {
    musicians: ((data ?? []) as Row[]).map((m) => ({
      name: [m.display_name, m.last_name].filter(Boolean).join(" ") || m.username || null,
      username: m.username,
      neighborhood: m.neighborhood,
      sings: (m.singing_voice ?? "").split(",").filter((v) => v && v !== "none"),
      instruments: m.instrument_levels ?? {},
      shared_songs: m.shared_count,
      some_shared_songs: m.top_shared ?? [],
      shared_genres: m.shared_genres ?? [],
      url: `${siteUrl}${m.username ? `/u/${m.username}` : `/profile/${m.user_id}`}`,
    })),
  };
}
