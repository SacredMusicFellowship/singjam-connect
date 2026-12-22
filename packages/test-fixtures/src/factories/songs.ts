import type { FixtureContext } from "../context";
import { ARTISTS, SINGER_SONGWRITER, HYMN_TAGS, ILAHI_TAGS, METERS, SONGS, SONGWRITERS, TAGS, TONALITIES } from "../names";
import type { ArtistRow, CollectionEntryRow, CollectionRow, PersonRow, SongComposerRow, SongLyricistRow, SongSourceRow, SongTagRow, SongRecordingArtistRow, SongRow, TextRow, TextSourceRow, TuneCreditRow, TuneRow } from "../types";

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
  const people: PersonRow[] = SONGWRITERS.map((name) => ({ id: ctx.id("person", name), name }));
  const artists: ArtistRow[] = ARTISTS.map((name) => ({ id: ctx.id("artist", name), name }));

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

  // A recording artist who also wrote their first song, linked to themselves as a songwriter
  // (migration 299). Added after the draws above so the rest of the catalog stays the same.
  const singer = artists.find((a) => a.name === SINGER_SONGWRITER)!;
  const writer = { id: ctx.id("person", singer.name), name: singer.name };
  const song = catalog.songs.find((s) => s.display_artist === singer.name)!;
  people.push(writer);
  singer.person_id = writer.id;
  catalog.songComposers.push({ song_id: song.id, person_id: writer.id });
  song.slug = songSlug(song.title, catalog.songComposers.filter((c) => c.song_id === song.id).map((c) => people.find((p) => p.id === c.person_id)!.name));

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
// source, like the ilahi. Text, tunes and writers are invented; the text is a
// paraphrase of the Te Deum so the prayer pages have songs to list.
export type HymnSettingsFixture = {
  people: PersonRow[]; texts: TextRow[]; textSources: TextSourceRow[]; tunes: TuneRow[]; tuneCredits: TuneCreditRow[];
  collections: CollectionRow[]; collectionEntries: CollectionEntryRow[];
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
  // Both settings in one fake book, so /books and /browse have a songbook to show.
  const book: CollectionRow = { id: ctx.id("collection", "Fixture Hymnal"), name: "Fixture Hymnal", kind: "hymnal" };
  return {
    people: [poet, ...settings.map((s) => s.composer)],
    texts: [text],
    textSources: [{ text_id: text.id, prayer_slug: "te-deum", relation: "paraphrase" }],
    tunes: settings.map((s) => s.tune),
    tuneCredits: settings.map((s) => ({ tune_id: s.tune.id, person_id: s.composer.id })),
    collections: [book],
    collectionEntries: settings.map((s, i) => ({ collection_id: book.id, song_id: s.songId, number: String(i + 1) })),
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
