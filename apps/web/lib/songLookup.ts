import type { SupabaseClient } from "@supabase/supabase-js";
import { closestArtist, fetchAllRows, isNearTitle, isOfficialYouTubeUpload, isSameArtistName, isSameArtistSpelling, isSameTitle, sameSong, tidyArtistName, UNKNOWN_RECORDING_ARTIST, usesTuneNames, youTubeVideoId, type RecordingLink } from "@singjam/core";
import { getSpotifyToken } from "@/lib/spotify";

const REISSUE_SUFFIX = /\s+-\s+.*(remaster|version|mono|stereo|edit|mix|live).*$|\s*\((?:[^)]*(remaster|version|mono|stereo|edit|mix))[^)]*\)/i;

// `byName` says the track is by the name searched for, not a same-titled track by someone else.
export type SpotifyMatch = { title: string; artist: string; spotify_url: string; release_year: number | null; byName?: boolean };

async function searchSpotify(q: string, token: string): Promise<any[]> {
  const res = await fetch(`https://api.spotify.com/v1/search?q=${encodeURIComponent(q)}&type=track&limit=10`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.ok ? (await res.json()).tracks?.items ?? [] : [];
}

export async function findOnSpotify(title: string, artist: string): Promise<SpotifyMatch | null> {
  const token = await getSpotifyToken();
  if (!token) return null;
  // Spotify's artist filter guesses rather than matches ("Doly Parton" returns a
  // Bad Wolves cover), so every result is checked: this title, by the typed artist
  // allowing a typo. A plain search forgives typos the filter misses. Failing both,
  // a same-titled track under another name ("CCR") is still taken.
  const titled = (t: any) => isSameTitle(t.name.replace(REISSUE_SUFFIX, ""), title);
  const byArtist = (t: any) => titled(t) && (!artist || isSameArtistSpelling(artist, t.artists?.[0]?.name ?? ""));
  const filtered = await searchSpotify(artist ? `track:${title} artist:${artist}` : `track:${title}`, token);
  let items = filtered.filter(byArtist);
  if (!items.length && artist) items = (await searchSpotify(`${title} ${artist}`, token)).filter(byArtist);
  const byName = !!artist && items.length > 0;
  if (!items.length) items = filtered.filter(titled).slice(0, 1);
  // Prefer the original album or single over a compilation of the same track.
  const track = [...items].sort((a, b) => (a.album?.album_type === "compilation" ? 1 : 0) - (b.album?.album_type === "compilation" ? 1 : 0))[0];
  if (!track) return null;
  return {
    title: track.name.replace(REISSUE_SUFFIX, "").trim(),
    artist: track.artists?.[0]?.name ?? artist,
    spotify_url: track.external_urls?.spotify,
    release_year: parseInt(track.album?.release_date?.slice(0, 4)) || null,
    byName,
  };
}

// The track a pasted Spotify link points at.
export async function spotifyTrack(trackId: string): Promise<SpotifyMatch | null> {
  const token = await getSpotifyToken();
  if (!token) return null;
  const res = await fetch(`https://api.spotify.com/v1/tracks/${encodeURIComponent(trackId)}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) return null;
  const track = await res.json();
  return {
    title: String(track.name ?? "").replace(REISSUE_SUFFIX, "").trim(),
    artist: track.artists?.[0]?.name ?? "",
    spotify_url: track.external_urls?.spotify ?? `https://open.spotify.com/track/${trackId}`,
    release_year: parseInt(track.album?.release_date?.slice(0, 4)) || null,
  };
}

// One search (100 of the 10,000 free daily units). The preview can be any music
// video; only an official upload is kept as the recording's link.
export async function findOnYouTube(title: string, artist: string) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return null;
  const q = encodeURIComponent(`${artist} ${title}`);
  const res = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&maxResults=10&q=${q}&key=${key}`);
  if (!res.ok) return null;
  const items: any[] = (await res.json()).items ?? [];
  const official = items.find((v) => isOfficialYouTubeUpload(v.snippet, title, artist));
  const pick = official ?? items[0];
  return pick ? { youtube_id: pick.id.videoId as string, youtube_official: !!official } : null;
}

// A video the catalogue already holds for this song, so no search is spent on it.
// Preview only: the song may be a near match, so the add never copies its link.
export async function savedYouTube(db: SupabaseClient, songId: string) {
  const { data } = await db
    .from("song_recording_artists")
    .select("youtube_url")
    .eq("song_id", songId)
    .not("youtube_url", "is", null)
    .order("position")
    .limit(1)
    .maybeSingle();
  const id = youTubeVideoId(data?.youtube_url);
  return id ? { youtube_id: id, youtube_official: false } : null;
}

export type KnownArtist = { id: string; name: string };

// The artist we already have that this name spells, exactly or with a typo, so
// adding a song never creates "Fleewood Mac" beside "Fleetwood Mac". Throws on a
// database error rather than risk creating a duplicate.
export async function findKnownArtist(db: SupabaseClient, name: string | null): Promise<KnownArtist | null> {
  if (!name?.trim()) return null;
  const { data, error } = await db.rpc("similar_artists", { q: name.trim() });
  if (error) throw error;
  const rows = (data ?? []) as KnownArtist[];
  const pick = closestArtist(name, rows.map((r) => r.name));
  return rows.find((r) => r.name === pick) ?? null;
}

// Spotify's spelling of an artist, when it has one by this name ignoring case,
// accents and punctuation ("sigur ros" → "Sigur Rós").
async function spotifyArtistName(name: string): Promise<string | null> {
  const token = await getSpotifyToken().catch(() => null);
  if (!token) return null;
  const res = await fetch(`https://api.spotify.com/v1/search?q=${encodeURIComponent(name)}&type=artist&limit=10`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(4000),
  }).catch(() => null);
  if (!res?.ok) return null;
  const items: { name?: string }[] = (await res.json()).artists?.items ?? [];
  return items.map((a) => a.name ?? "").find((found) => isSameArtistName(name, found)) ?? null;
}

// How an artist's name is stored: ours when we have them (a typo or another
// case of a name we hold), else Spotify's spelling, else the name tidied.
export async function resolveArtist(db: SupabaseClient, name: string): Promise<{ id: string | null; name: string }> {
  const known = await findKnownArtist(db, name);
  if (known) return known;
  return { id: null, name: (await spotifyArtistName(name)) ?? tidyArtistName(name) };
}

export async function findOrCreateArtist(db: SupabaseClient, name: string): Promise<string | null> {
  const artist = await resolveArtist(db, name);
  if (artist.id) return artist.id;
  const { data: created } = await db.from("artists").insert({ name: artist.name }).select("id").single();
  return created?.id ?? (await findKnownArtist(db, artist.name))?.id ?? null;
}

export type TextTune = { id: string; slug: string | null; title: string; display_artist: string | null; tune_id: string | null; tune: string | null };
export type TextTunes = { text_id: string; tunes: TextTune[] };

// When the song we found is a text we hold, every song of that text, one per
// tune, so the person can pick theirs or add the tune they sing it to. A song
// with no tune name goes by who wrote its music ("Nurit Hirsh", "Traditional
// Jewish (Moroccan)"), and one with no artist line by its first recording.
export async function findTextTunes(db: SupabaseClient, songId: string): Promise<TextTunes | null> {
  const { data: song, error } = await db.from("songs").select("text_id").eq("id", songId).maybeSingle();
  if (error) throw error;
  return song?.text_id ? tunesOfText(db, song.text_id) : null;
}

// The same for a text chosen on its own page, with what adding a setting needs to know about it.
export async function findTextSettings(db: SupabaseClient, textId: string) {
  const { data: text, error } = await db.from("texts").select("id, slug, title, text_tags(tags(name, type))").eq("id", textId).maybeSingle();
  if (error) throw error;
  if (!text) return null;
  const communities = ((text.text_tags ?? []) as any[]).map((t) => t.tags).filter((t) => t?.type === "community").map((t) => t.name as string);
  return { ...(await tunesOfText(db, text.id)), slug: text.slug as string, title: text.title as string, tuneNames: usesTuneNames(communities) };
}

// The song of this text that already has this recording.
export async function settingWithRecording(db: SupabaseClient, textId: string, link: RecordingLink) {
  const [column, recording] = link.kind === "youtube" ? ["youtube_url", link.id] : ["spotify_url", link.trackId];
  const { data, error } = await db.from("songs")
    .select(column === "youtube_url" ? "id, slug, song_recording_artists!inner(youtube_url)" : "id, slug, song_recording_artists!inner(spotify_url)")
    .eq("text_id", textId).ilike(`song_recording_artists.${column}`, `%${recording.replace(/[\\%_]/g, "\\$&")}%`).limit(1).maybeSingle();
  if (error) throw error;
  const row = data as { id: string; slug: string | null } | null;
  return row ? { id: row.id, slug: row.slug } : null;
}

async function tunesOfText(db: SupabaseClient, textId: string): Promise<TextTunes> {
  const { data, error: tunesError } = await db
    .from("songs")
    .select("id, slug, title, display_artist, tune_id, tunes(name), song_composers(people(name)), song_recording_artists(position, artists(name))")
    .eq("text_id", textId)
    .order("id");
  if (tunesError) throw tunesError;
  const { data: origins, error: originsError } = await db.rpc("song_origins", { p_song_ids: (data ?? []).map((s) => s.id) });
  if (originsError) throw originsError;
  const originOf = new Map(((origins ?? []) as any[]).map((o) => [o.song_id, o.origin as string | null]));
  const musicBy = (s: any): string | null => {
    const names: string[] = (s.song_composers ?? []).map((c: any) => c.people?.name).filter(Boolean).sort();
    return names.map((n) => (n === "Traditional" && originOf.get(s.id) ? `Traditional ${originOf.get(s.id)}` : n)).join(", ") || null;
  };
  const firstRecording = (s: any): string | null =>
    [...(s.song_recording_artists ?? [])].sort((a: any, b: any) => (a.position ?? 99) - (b.position ?? 99))
      .map((r: any) => r.artists?.name).find((n: string | undefined) => n && n !== UNKNOWN_RECORDING_ARTIST) ?? null;
  const tunes = ((data ?? []) as any[])
    .map((s) => {
      const tune = s.tunes?.name ?? musicBy(s);
      const artist = s.display_artist ?? firstRecording(s);
      return { id: s.id, slug: s.slug, title: s.title, display_artist: artist === tune ? null : artist, tune_id: s.tune_id, tune };
    })
    .sort((a, b) => (a.tune === null ? 1 : 0) - (b.tune === null ? 1 : 0) || (a.tune ?? "").localeCompare(b.tune ?? ""));
  return { text_id: textId, tunes };
}

export type ExistingSong = { id: string; slug: string | null; title: string; display_artist: string | null; match: "same" | "possible" };

// Candidates come from search_songs (the library search: stemmed full-text plus
// alternate titles), so "The Sounds of Silence" turns up for "sound of silence";
// sameSong then decides which of them is really this song. The artist's own songs
// are checked too, allowing a typo in the title ("Everywere"), which search misses.
export async function findExistingSong(db: SupabaseClient, titles: string[], artist: string | null): Promise<ExistingSong | null> {
  const seen = new Map<string, any>();
  for (const q of [...new Set(titles.filter(Boolean))]) {
    const { data } = await db.rpc("search_songs", { q, limit_n: 25 });
    for (const row of data ?? []) seen.set(row.song_id, row);
  }
  const matches: ExistingSong[] = [];
  for (const row of seen.values()) {
    const artists = [
      ...((row.recording_artists ?? []) as { name: string }[]).map((r) => r.name),
      ...(row.display_artist ? String(row.display_artist).split(", ") : []),
    ];
    const titlesToTry = [row.title, ...((row.aka ?? []) as string[])];
    const verdict = titles
      .map((t) => titlesToTry.map((rt) => sameSong({ title: t, artists: artist ? [artist] : [] }, { title: rt, artists })))
      .flat()
      .reduce<"same" | "possible" | false>((best, v) => (best === "same" || v === "same" ? "same" : best || v), false);
    if (verdict) matches.push({ id: row.song_id, slug: row.slug, title: row.title, display_artist: row.display_artist, match: verdict });
  }
  const known = await findKnownArtist(db, artist);
  if (known) {
    const rows = await fetchAllRows<any>((from, to) =>
      db
        .from("song_recording_artists")
        .select("song_id, songs(slug, title, display_artist, song_alternate_titles(title))")
        .eq("artist_id", known.id)
        .order("song_id")
        .range(from, to),
    );
    for (const r of rows) {
      const song = r.songs;
      if (!song || matches.some((m) => m.id === r.song_id)) continue;
      const names = [song.title, ...(song.song_alternate_titles ?? []).map((a: { title: string }) => a.title)];
      if (!titles.some((t) => names.some((n) => isNearTitle(t, n)))) continue;
      const exact = titles.some((t) => names.some((n) => isSameTitle(t, n)));
      matches.push({ id: r.song_id, slug: song.slug, title: song.title, display_artist: song.display_artist, match: exact ? "same" : "possible" });
    }
  }
  return matches.find((m) => m.match === "same") ?? matches[0] ?? null;
}

// A pasted YouTube video's title and channel, from YouTube's oEmbed (free, no quota).
export async function youtubeVideo(videoId: string): Promise<{ title: string; channel: string } | null> {
  const url = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  const res = await fetch(`https://www.youtube.com/oembed?${new URLSearchParams({ url, format: "json" })}`, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) return null;
  const json = await res.json();
  return typeof json.title === "string" ? { title: json.title, channel: typeof json.author_name === "string" ? json.author_name : "" } : null;
}

// The song in the catalogue that already links this video or track, if any.
export async function songWithRecording(admin: SupabaseClient, link: { kind: "youtube"; id: string } | { kind: "spotify"; trackId: string }) {
  // YouTube ids can hold "_", a LIKE wildcard.
  const id = (link.kind === "youtube" ? link.id : link.trackId).replace(/[\\%_]/g, "\\$&");
  const column = link.kind === "youtube" ? "youtube_url" : "spotify_url";
  const { data: recording } = await admin.from("song_recording_artists").select("song_id").ilike(column, `%${id}%`).limit(1).maybeSingle();
  const songId = recording?.song_id;
  if (!songId) return null;
  const { data } = await admin.from("songs").select("id, slug, title, display_artist").eq("id", songId).maybeSingle();
  return data ?? null;
}
