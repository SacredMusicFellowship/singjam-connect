import { scriptureCorpus, type CardLine, type YearPrecision } from "@singjam/core";
type Named = { id: string; name: string };
type Recording = { id: string; year: number | null; youtube_url: string | null; spotify_url?: string | null };
export type SongOrigin = { name: string; type: "culture" | "community" };
type PendingRecording = { name: string; year: number | null; spotify_url: string | null };

export type SongForm = {
  title: string;
  displayArtist: string;
  firstLine: string;
  hook: string;
  notes: string;
  // Set only when the notes are exactly what a review suggested (migration 246).
  notesSource?: "wikipedia" | "ai";
  geniusUrl: string;
  chordChartUrl: string;
  scoreUrl: string;
  translationUrl: string;
  year: string;
  yearWritten: string;
  yearWrittenPrecision?: YearPrecision;
  tonalities: string[];
  meters: string[];
  vibe: "Banger" | "Ballad" | null;
  knownByRecording: boolean | null;
  cardLine?: CardLine | null;
  textId?: string;
  tuneId?: string;
  genres: string[];
  themes: string[];
  languages: string[];
  cultures: string[];
  forms: string[];
  occasions: string[];
  communities: string[];
  modes?: string[];
  rhythms?: string[];
  composers: Iterable<string>;
  lyricists: Iterable<string>;
  pendingComposerNames: string[];
  pendingLyricistNames: string[];
  // Where the melody and the words come from (song_tags context music / lyrics): a
  // culture or a community. Left as saved when undefined; null clears it.
  musicOrigin?: SongOrigin | null;
  lyricsOrigin?: SongOrigin | null;
  recordingArtists: Recording[];
  pendingRecordingArtists: PendingRecording[];
  productions: Iterable<string>;
  pendingProductionNames: string[];
  productionYears: Record<string, string>;
  hadRecordingArtists: boolean;
  // Scripture the song sets itself (song_sources, migration 260); left alone when absent.
  sources?: SongSource[];
  // Lyricists who added lines to the text rather than writing it (migration 297); left alone when absent.
  addedLyricists?: string[];
};

type SongSource = {
  corpus?: string | null; book: string | null; chapter_start: number | null; verse_start: number | null;
  chapter_end?: number | null; verse_end?: number | null; citation?: string | null; relation?: string | null;
  prayer_id?: string | null;
};

function parseYear(v: string | undefined): number | null {
  const n = parseInt(v ?? "", 10);
  return Number.isFinite(n) ? n : null;
}

const origin = (o: SongOrigin | null) => (o?.name.trim() ? { type: o.type, name: o.name.trim() } : null);

const personName = (n: string) => (/^\[traditional\]$/i.test(n.trim()) ? "Traditional" : n.trim());

// The argument save_song (migrations 200 and 202) takes: the whole editor form in one
// object, saved in one transaction.
// The editor starts a song with no lyricists on its composers, since the same
// people usually write both. Not a setting of a text, prayer or verse: its
// words are by whoever wrote that, not by the composer.
export function initialLyricistIds(song: {
  song_composers: { person_id: string }[];
  song_lyricists: { person_id: string }[];
  text_id?: string | null;
  song_sources?: unknown[] | null;
}): string[] {
  const lyricists = song.song_lyricists.map((x) => x.person_id);
  if (lyricists.length || song.text_id || song.song_sources?.length) return lyricists;
  return song.song_composers.map((x) => x.person_id);
}

export function songSavePayload(form: SongForm, lookups: { people: Named[]; artists: Named[] }) {
  const composerIds = [...form.composers];
  const lyricistIds = [...form.lyricists];
  const artistName = (id: string) => lookups.artists.find((a) => a.id === id)?.name;
  const recordingNames = form.recordingArtists.map((e) => artistName(e.id)).filter((n): n is string => !!n);
  const pending = form.pendingRecordingArtists.filter(
    (ra, i, all) =>
      !recordingNames.some((n) => n.toLowerCase() === ra.name.trim().toLowerCase()) &&
      all.findIndex((x) => x.name.trim().toLowerCase() === ra.name.trim().toLowerCase()) === i
  );

  return {
    fields: {
      title: form.title.trim(),
      display_artist: recordingNames.join(", ") || (form.hadRecordingArtists ? null : form.displayArtist.trim() || null),
      first_line: form.firstLine,
      hook: form.hook,
      notes: form.notes,
      genius_url: form.geniusUrl,
      chord_chart_url: form.chordChartUrl,
      score_url: form.scoreUrl,
      translation_url: form.translationUrl,
      year: parseYear(form.year),
      year_written: parseYear(form.yearWritten),
      ...(form.yearWrittenPrecision !== undefined
        ? { year_written_precision: parseYear(form.yearWritten) == null ? "exact" : form.yearWrittenPrecision }
        : {}),
      tonality: form.tonalities.join(", "),
      meter: form.meters.join(", "),
      vibe: form.vibe,
      known_by_recording: form.knownByRecording,
      ...(form.cardLine !== undefined ? { card_line: form.cardLine } : {}),
      ...(form.textId !== undefined ? { text_id: form.textId || null } : {}),
      ...(form.tuneId !== undefined ? { tune_id: form.tuneId || null } : {}),
      ...(form.notesSource ? { notes_source: form.notesSource } : {}),
    },
    tags: {
      genre: form.genres,
      theme: form.themes,
      language: form.languages,
      culture: form.cultures,
      form: form.forms,
      occasion: form.occasions,
      community: form.communities,
      ...(form.modes ? { mode: form.modes } : {}),
      ...(form.rhythms ? { rhythm: form.rhythms } : {}),
    },
    composer_ids: composerIds,
    composer_names: form.pendingComposerNames.map(personName),
    lyricist_ids: lyricistIds,
    lyricist_names: form.pendingLyricistNames.map(personName),
    ...(form.addedLyricists ? { added_lyricist_ids: form.addedLyricists } : {}),
    ...(form.musicOrigin !== undefined ? { music_tag: origin(form.musicOrigin) } : {}),
    ...(form.lyricsOrigin !== undefined ? { lyric_tag: origin(form.lyricsOrigin) } : {}),
    recordings: [
      // A recording without a spotify_url key keeps the stored link.
      ...form.recordingArtists.map((e) => ({
        artist_id: e.id,
        year: e.year,
        youtube_url: e.youtube_url ?? null,
        ...("spotify_url" in e ? { spotify_url: e.spotify_url ?? null } : {}),
      })),
      ...pending.map((ra) => ({ name: ra.name.trim(), year: ra.year, youtube_url: null, spotify_url: ra.spotify_url ?? null })),
    ],
    productions: [
      ...[...form.productions].map((id) => ({ id, year: parseYear(form.productionYears[id]) })),
      ...form.pendingProductionNames.map((name) => ({ id: null, name, year: parseYear(form.productionYears[`new:${name}`]) })),
    ],
    ...(form.sources ? {
      sources: form.sources.map((r) => ({
        corpus: r.corpus ?? (r.book ? scriptureCorpus(r.book) : null) ?? "other", book: r.book, chapter_start: r.chapter_start, verse_start: r.verse_start,
        chapter_end: r.chapter_end ?? null, verse_end: r.verse_end ?? null, citation: r.citation ?? null, relation: r.relation ?? "quoted",
        prayer_id: r.prayer_id ?? null,
      })),
    } : {}),
  };
}
