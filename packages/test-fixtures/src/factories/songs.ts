import type { FixtureContext } from "../context";
import { ARTISTS, HYMN_TAGS, ILAHI_TAGS, METERS, SONGS, SONGWRITERS, TAGS, TONALITIES } from "../names";
import type { ArtistRow, PersonRow, SongComposerRow, SongLyricistRow, SongSourceRow, SongTagRow, SongRecordingArtistRow, SongRow, TextRow, TuneCreditRow, TuneRow } from "../types";

export type SongCatalog = {
  people: PersonRow[];
  artists: ArtistRow[];
  songs: SongRow[];
  songComposers: SongComposerRow[];
  songRecordingArtists: SongRecordingArtistRow[];
  songTags: SongTagRow[];
};

// The slug the database gives a song (song_slug_base, migrations 196 and 202): the title, then up to
// three writers A–Z, Turkish ı as i (migration 258), accents dropped, hyphens and slashes as spaces, only letters, digits and
// spaces kept, spaces as hyphens. The fixtures have no lyricists or music-culture tags, so writers
// are the composers. The database sets it on insert; this predicts it so tests can link to songs.
export function songSlug(title: string, writers: string[]): string {
  const unique = [...new Map(writers.map((w) => [w.toLowerCase(), w])).values()]
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
    .slice(0, 3);
  return [title, ...unique]
    .join(" ")
    .replace(/ı/g, "i")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[-/\u2010-\u2015]/g, " ")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

export function buildSongCatalog(ctx: FixtureContext): SongCatalog {
  const { rng } = ctx;
  const people = SONGWRITERS.map((name) => ({ id: ctx.id("person", name), name }));
  const artists = ARTISTS.map((name) => ({ id: ctx.id("artist", name), name }));

  const catalog: SongCatalog = { people, artists, songs: [], songComposers: [], songRecordingArtists: [], songTags: [] };

  SONGS.forEach((spec, index) => {
    const id = ctx.id("song", spec.title);
    const composers = rng.sample(people, rng.int(1, 2));
    const artist = artists[index % artists.length];
    const year = rng.int(1958, 2024);

    catalog.songs.push({
      id,
      title: spec.title,
      slug: songSlug(spec.title, composers.map((c) => c.name)),
      display_artist: artist.name,
      first_line: spec.firstLine,
      year,
      tonality: rng.pick(TONALITIES),
      meter: rng.pick(METERS),
      vibe: spec.vibe,
      // No links to real recordings or charts.
      chord_chart_url: null,
      score_url: null,
    });
    for (const person of composers) catalog.songComposers.push({ song_id: id, person_id: person.id });
    catalog.songRecordingArtists.push({ song_id: id, artist_id: artist.id, year, position: 0 });
    catalog.songTags.push({ song_id: id, tag_type: TAGS[spec.genre], tag_name: spec.genre });
  });

  return catalog;
}

// One ilahi in a maqam (migration 256): a poet credited as lyricist, a maqam
// and usul, and a score link. Built without the
// random source and kept out of the catalog the repertoires sample, so adding
// it leaves every other fixture as it was. Title and poet are invented.
export type IlahiFixture = { people: PersonRow[]; song: SongRow; songComposers: SongComposerRow[]; songLyricists: SongLyricistRow[]; songTags: SongTagRow[] };

export function buildIlahi(ctx: FixtureContext): IlahiFixture {
  const title = "Gönül Bahçesinde Açan Gül";
  const poet = { id: ctx.id("person", "Derviş Hasan Yıldız"), name: "Derviş Hasan Yıldız" };
  const id = ctx.id("song", title);
  return {
    people: [poet],
    song: {
      id, title, slug: songSlug(title, [poet.name]), display_artist: null,
      first_line: null, year: null, tonality: null, meter: null, vibe: null,
      chord_chart_url: null, score_url: "https://dilbeyti.com/en/besteler/99999",
    },
    songComposers: [],
    songLyricists: [{ song_id: id, person_id: poet.id }],
    songTags: Object.entries(ILAHI_TAGS).map(([tag_name, tag_type]) => ({ song_id: id, tag_type, tag_name })),
  };
}

// One hymn text sung to two tunes: each pairing (a setting) is its own song, as
// in the catalogue (one card per tune, 2026-11-24), so cards credit "Words: … ·
// Music: …" and lists keep the two side by side. Built without the random
// source, like the ilahi. Text, tunes and writers are invented.
export type HymnSettingsFixture = {
  people: PersonRow[]; texts: TextRow[]; tunes: TuneRow[]; tuneCredits: TuneCreditRow[];
  songs: SongRow[]; songComposers: SongComposerRow[]; songLyricists: SongLyricistRow[]; songTags: SongTagRow[];
  songSources: SongSourceRow[];
};

export function buildHymnSettings(ctx: FixtureContext): HymnSettingsFixture {
  const title = "Lantern of the Morning";
  const poet = { id: ctx.id("person", "Ada Whitcombe"), name: "Ada Whitcombe" };
  const text: TextRow = { id: ctx.id("text", title), title, kind: "hymn" };
  const settings = [
    { tune: "Fernhollow", composer: "Josiah Pell" },
    { tune: "Carrow Green", composer: "Miriam Ashdown" },
  ].map(({ tune, composer }) => ({
    tune: { id: ctx.id("tune", tune), name: tune },
    composer: { id: ctx.id("person", composer), name: composer },
    songId: ctx.id("song", `${title} (${tune})`),
  }));
  return {
    people: [poet, ...settings.map((s) => s.composer)],
    texts: [text],
    tunes: settings.map((s) => s.tune),
    tuneCredits: settings.map((s) => ({ tune_id: s.tune.id, person_id: s.composer.id })),
    songs: settings.map((s) => ({
      id: s.songId, title, slug: songSlug(title, [poet.name, s.composer.name]), display_artist: null,
      first_line: null, year: null, tonality: null, meter: null, vibe: null, chord_chart_url: null, score_url: null,
      text_id: text.id, tune_id: s.tune.id, card_line: "tune",
    })),
    songComposers: settings.map((s) => ({ song_id: s.songId, person_id: s.composer.id })),
    songLyricists: settings.map((s) => ({ song_id: s.songId, person_id: poet.id })),
    songTags: settings.flatMap((s) => Object.entries(HYMN_TAGS).map(([tag_name, tag_type]) => ({ song_id: s.songId, tag_type, tag_name }))),
    // The text paraphrases "the wings of the morning", so /scripture has a chapter to show.
    songSources: settings.map((s) => ({ song_id: s.songId, corpus: "tanakh", book: "Psalms", chapter_start: 139, verse_start: 9, relation: "paraphrase" })),
  };
}
