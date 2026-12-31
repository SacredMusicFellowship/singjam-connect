import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { refreshSongPages } from "@/lib/refreshCatalogue";
import { supabaseAdmin as admin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";
import { appBearer, supabaseFromBearer } from "@/lib/supabase/bearer";
import { findExistingSong, findKnownArtist, findOrCreateArtist, resolveArtist, findOnSpotify, findTextSettings, findTextTunes, settingWithRecording, spotifyTrack } from "@/lib/songLookup";
import { triggerSongEnrichment } from "@/lib/triggerSongEnrichment";
import { idsFor, tagIds } from "@/lib/songEnrichment";
import { parseTagSpecs, parseWriters } from "@/lib/songAddDetails";
import { youtubePerformer } from "@/lib/youtubePerformer";
import { cleanTuneName, isPlaceholderArtist, loadAddHintSuggestions, parseAddHints, parseRecordingLink, UNKNOWN_RECORDING_ARTIST } from "@singjam/core";

// The tag names of the jam a set belongs to, as context for enrichment.
async function setContext(db: ReturnType<typeof admin>, setId: unknown): Promise<string[]> {
  if (typeof setId !== "string" || !/^[0-9a-f-]{36}$/i.test(setId)) return [];
  const { data: set } = await db.from("sets").select("jam_id").eq("id", setId).maybeSingle();
  if (!set?.jam_id) return [];
  const { data } = await db.from("jam_tags").select("tags(name)").eq("jam_id", set.jam_id);
  return ((data ?? []) as any[]).map((r) => r.tags?.name).filter((n): n is string => !!n);
}

// A recording someone linked to: a YouTube video, or a Spotify track and who it's by.
async function fromRecordingLink(db: ReturnType<typeof admin>, link: NonNullable<ReturnType<typeof parseRecordingLink>>) {
  if (link.kind === "youtube") return { artist: null, spotifyUrl: null, releaseYear: null, recordingVideo: link.url };
  const track = await spotifyTrack(link.trackId).catch(() => null);
  if (!track?.artist || isPlaceholderArtist(track.artist)) return { error: "We couldn't read that Spotify link. Try a YouTube link instead." };
  const artist = (await findKnownArtist(db, track.artist))?.name ?? track.artist;
  return { artist, spotifyUrl: link.url as string | null, releaseYear: track.release_year as number | null, recordingVideo: null };
}

// Adds a song the user has confirmed (title, artist and the Spotify/YouTube match
// from /api/songs/lookup). Everything else — writers, years, key, tags, lyrics —
// is filled in afterwards by the enrichment job; nobody reviews it by hand.
// Older clients send only title/artist; those are matched on Spotify here.
// Admins and song editors (the CSV import) may also send sourced writers and
// tags and a first line, which enrichment then leaves alone, and no_recording
// for a traditional song that has no recording to match. Anyone may add hints
// (kinds and their hints, writers_hint, first_line_hint, and set_id for the set
// it's being added to), which enrichment uses but never saves as facts on their
// own. A culture or tradition is kept only when it's one of our tags.
// text_id (a text's own page) adds another setting of that text: it needs only
// new_tune's recording link, and says who wrote the music in writers_hint.
// tune_id (a tune's own page) adds other words sung to that tune: the title is
// the words', writers_hint says who wrote them, and recording_url is optional.
export async function POST(req: Request) {
  const supabase = await supabaseServer();
  let user = (await supabase.auth.getUser()).data.user ?? null;
  if (!user) {
    const bearer = appBearer(req);
    if (bearer) user = (await supabaseFromBearer(bearer).auth.getUser()).data.user ?? null;
  }
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  if (!body.title?.trim()) return NextResponse.json({ error: "Title is required" }, { status: 400 });

  let title: string = body.title.trim();
  const noRecording = body.no_recording === true;
  let artist: string | null = noRecording || isPlaceholderArtist(body.artist) ? null : body.artist?.trim() || null;
  let spotifyUrl: string | null = body.spotify_url ?? null;
  let releaseYear: number | null = typeof body.release_year === "number" ? body.release_year : null;
  const confirmedVideo = body.confirmed && /^[A-Za-z0-9_-]{11}$/.test(body.youtube_id ?? "") ? `https://www.youtube.com/watch?v=${body.youtube_id}` : null;
  const namedPerformer = typeof body.youtube_performer === "string" && !isPlaceholderArtist(body.youtube_performer)
    ? body.youtube_performer.trim() || null : null;

  if (!body.confirmed && !noRecording) {
    const match = await findOnSpotify(title, artist ?? "").catch(() => null);
    // With no artist sent, a same-titled track is someone's cover, not this song's artist.
    if (match && !isPlaceholderArtist(match.artist) && (artist || match.byName)) ({ title, artist, spotify_url: spotifyUrl, release_year: releaseYear } = match);
    // The CSV import's titles are sourced; Spotify's track name ("Graves Into
    // Gardens (Live)", "Trust In God (feat. Chris Brown)") only supplies the recording.
    if (match && body.keep_title === true) title = body.title.trim();
  }

  const db = admin();
  // Whatever the client sent, a misspelling of an artist we have becomes our spelling.
  if (artist) artist = (await resolveArtist(db, artist)).name;
  const writers = parseWriters(body.writers);
  const tagSpecs = parseTagSpecs(body.tags);
  const firstLine = typeof body.first_line === "string" ? body.first_line.trim() || null : null;
  if (writers.length || tagSpecs.length || firstLine) {
    const { data: profile } = await db.from("profiles").select("role").eq("id", user.id).single();
    if (!["admin", "song_editor"].includes(profile?.role)) {
      return NextResponse.json({ error: "Only song editors can set writers, tags or a first line when adding a song" }, { status: 403 });
    }
  }
  const setting = typeof body.text_id === "string" && /^[0-9a-f-]{36}$/i.test(body.text_id) ? await findTextSettings(db, body.text_id) : null;
  if (body.text_id && !setting) return NextResponse.json({ error: "We couldn't find that text." }, { status: 404 });
  const onTune = !setting && typeof body.tune_id === "string" && /^[0-9a-f-]{36}$/i.test(body.tune_id)
    ? (await db.from("tunes").select("id, slug, name, tune_credits(role, person_id)").eq("id", body.tune_id).maybeSingle()).data
    : null;
  if (body.tune_id && !setting && !onTune) return NextResponse.json({ error: "We couldn't find that tune." }, { status: 404 });
  const existing = setting || onTune ? null : await findExistingSong(db, [title, body.title.trim()], artist);
  let recordingVideo = confirmedVideo;
  let videoArtist = namedPerformer ?? (body.youtube_official ? artist : null);
  const [context, origin, community] = await Promise.all([
    setContext(db, body.set_id), loadAddHintSuggestions(db, "origin"), loadAddHintSuggestions(db, "community"),
  ]);
  let hints = parseAddHints(body, context, { origin, community });
  let textId: string | null = null;
  let tuneId: string | null = null;

  // Another tune of a text we hold is a song of its own (one card per tune),
  // added only with a recording of it, which is how we know which melody it is.
  // A song with a recording artist and no tune sent is a different song that
  // shares the title (a pop "Hallelujah" beside the hymn), added the usual way.
  const family = setting ?? (existing && body.add_anyway && (body.new_tune || !artist) ? await findTextTunes(db, existing.id) : null);
  if (family) {
    const link = parseRecordingLink(body.new_tune?.recording_url);
    if (!link) return NextResponse.json({ error: "Add a link to a recording of this tune, so we know which melody it is." }, { status: 400 });
    if (setting) {
      const held = await settingWithRecording(db, setting.text_id, link);
      if (held) return NextResponse.json({ error: "That recording is already on one of these settings.", ...held }, { status: 409 });
    }
    const tuneName = setting && !setting.tuneNames ? null : cleanTuneName(body.new_tune?.name);
    let tuneHint: string | null = null;
    if (tuneName) {
      const { data: tune, error: tuneErr } = await db.from("tunes").select("id").ilike("name", tuneName.replace(/[\\%_]/g, "\\$&")).limit(1).maybeSingle();
      if (tuneErr) return NextResponse.json({ error: tuneErr.message }, { status: 500 });
      const taken = tune && family.tunes.find((t) => t.tune_id === tune.id);
      if (taken) return NextResponse.json({ error: "This tune is already in our library.", id: taken.id, slug: taken.slug }, { status: 409 });
      if (tune) tuneId = tune.id;
      else tuneHint = tuneName;
    }
    textId = family.text_id;
    title = setting?.title ?? existing!.title;
    const recording = await fromRecordingLink(db, link);
    if ("error" in recording) return NextResponse.json({ error: recording.error }, { status: 400 });
    ({ artist, spotifyUrl, releaseYear, recordingVideo } = recording);
    videoArtist = namedPerformer;
    hints = { ...hints, other_tune: true, ...(tuneHint ? { tune: tuneHint } : {}) };
  } else if (onTune) {
    const { data: same, error: sameErr } = await db.from("songs").select("id, slug").eq("tune_id", onTune.id)
      .ilike("title", title.replace(/[\\%_]/g, "\\$&")).limit(1).maybeSingle();
    if (sameErr) return NextResponse.json({ error: sameErr.message }, { status: 500 });
    if (same) return NextResponse.json({ error: "These words are already sung to this tune here.", id: same.id, slug: same.slug }, { status: 409 });
    const link = typeof body.recording_url === "string" && body.recording_url.trim() ? parseRecordingLink(body.recording_url) : null;
    if (body.recording_url?.trim?.() && !link) return NextResponse.json({ error: "Paste a link to one YouTube video or Spotify track." }, { status: 400 });
    const recording = link ? await fromRecordingLink(db, link) : { artist: null, spotifyUrl: null, releaseYear: null, recordingVideo: null };
    if ("error" in recording) return NextResponse.json({ error: recording.error }, { status: 400 });
    ({ artist, spotifyUrl, releaseYear, recordingVideo } = recording);
    videoArtist = namedPerformer;
    tuneId = onTune.id;
    hints = { ...hints, other_words: true, ...(onTune.name ? { tune: onTune.name } : {}) };
  } else if (existing && (existing.match === "same" || !body.add_anyway)) {
    return NextResponse.json({ error: "This song is already in our library.", id: existing.id, slug: existing.slug }, { status: 409 });
  }

  let displayArtist = artist;
  const versions = new Map<string, { spotify_url: string | null; youtube_url: string | null }>();
  if (artist) {
    const id = await findOrCreateArtist(db, artist);
    if (!id) return NextResponse.json({ error: "Could not save the recording artist" }, { status: 500 });
    versions.set(id, { spotify_url: spotifyUrl, youtube_url: null });
  }
  if (recordingVideo) {
    const inferred = videoArtist ? null : await youtubePerformer(
      db,
      recordingVideo,
      title,
      [artist, body.artist].filter((name): name is string => typeof name === "string" && !!name.trim() && !isPlaceholderArtist(name))
        .filter((name, index, names) => names.indexOf(name) === index),
      [...writers, ...parseWriters(body.writers_hint)],
    ).then((found) => found.artist).catch(() => null);
    // A cover by someone we can't name stays a preview when the song has its
    // artist: the hourly backfill finds that artist's own upload instead.
    const performer = videoArtist ?? inferred ?? (artist ? null : UNKNOWN_RECORDING_ARTIST);
    if (performer) {
      const id = performer === artist ? versions.keys().next().value : await findOrCreateArtist(db, performer);
      if (!id) return NextResponse.json({ error: "Could not save the video performer" }, { status: 500 });
      versions.set(id, { spotify_url: versions.get(id)?.spotify_url ?? null, youtube_url: recordingVideo });
      // With no tune to tell it apart, a setting goes by who performs it.
      if (setting && !tuneId && performer !== UNKNOWN_RECORDING_ARTIST) displayArtist ??= performer;
    }
  }

  const { data: song, error: songErr } = await db
    .from("songs")
    .insert({
      title, display_artist: displayArtist, first_line: firstLine, submitted_by: user.id, updated_at: new Date().toISOString(), enrichment_started_at: new Date().toISOString(),
      add_hints: hints, text_id: textId, tune_id: tuneId,
    })
    .select("id, slug")
    .single();
  // Two songs with one title and no artist or tune can't both be added (songs_title_artist_unique).
  if (songErr?.code === "23505") {
    if (setting) return NextResponse.json({ error: "Tell us who sings it, so we can tell this setting from the ones already here." }, { status: 400 });
    return NextResponse.json({ error: "A song with this title is already in our library. Open it, or add the recording artist so we can tell yours apart." }, { status: 409 });
  }
  if (songErr || !song) {
    return NextResponse.json({ error: songErr?.message ?? "Failed to create song" }, { status: 500 });
  }

  if (versions.size) {
    const { error } = await db.from("song_recording_artists").insert(
      [...versions].map(([artist_id, media], position) => ({
        song_id: song.id,
        artist_id,
        position,
        ...media,
        ...(media.youtube_url ? { youtube_ok: true } : {}),
      })),
    );
    if (error) {
      await db.from("songs").delete().eq("id", song.id);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  // Other words on a tune are sung to its music, credited as the tune credits it.
  const tuneComposers = onTune && !writers.length
    ? ((onTune.tune_credits ?? []) as { role: string; person_id: string }[]).filter((c) => c.role === "composer") : [];
  if (tuneComposers.length) await db.from("song_composers").insert(tuneComposers.map((c) => ({ song_id: song.id, person_id: c.person_id })));
  if (writers.length) {
    const people = (await idsFor(db, "people", writers)).map((person_id) => ({ song_id: song.id, person_id }));
    await db.from("song_composers").insert(people);
    await db.from("song_lyricists").insert(people);
  }
  for (const type of new Set(tagSpecs.map((t) => t.type))) {
    const ids = await tagIds(db, type, tagSpecs.filter((t) => t.type === type).map((t) => t.name));
    if (ids.length) await db.from("song_tags").insert(ids.map((tag_id) => ({ song_id: song.id, tag_id, context: "general" })));
  }

  await triggerSongEnrichment(song.id, releaseYear);
  // The address may have been opened, and cached as "not found", before the song existed.
  await refreshSongPages(db, [song.id]).catch(() => {});
  if (setting) revalidatePath(`/texts/${setting.slug}`);
  if (onTune) revalidatePath(`/tunes/${onTune.slug}`);
  return NextResponse.json({ id: song.id, slug: song.slug });
}
