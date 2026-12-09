import { UNKNOWN_RECORDING_ARTIST } from "./browsePaths";
import { songTagNames, type SongTagRow } from "./songTags";

type SongForJsonLd = {
  title: string;
  year_written?: number | null;
  year_written_precision?: string | null;
  song_composers?: { people: { name: string } | null }[] | null;
  song_lyricists?: { people: { name: string } | null }[] | null;
  song_alternate_titles?: { title: string | null }[] | null;
  song_recording_artists?: { year: number | null; artists: { name: string } | null }[] | null;
  song_tags?: SongTagRow[] | null;
};

const people = (rows: { people: { name: string } | null }[] | null | undefined) =>
  (rows ?? []).map((r) => r.people?.name).filter((n): n is string => !!n).map((name) => ({ "@type": "Person", name }));

/** schema.org MusicComposition for a song page: who wrote it, who recorded it, and its genres. */
export function songJsonLd(song: SongForJsonLd, url: string) {
  const composer = people(song.song_composers);
  const lyricist = people(song.song_lyricists);
  const alternateName = (song.song_alternate_titles ?? []).map((t) => t.title).filter((t): t is string => !!t);
  const recordedAs = (song.song_recording_artists ?? [])
    .filter((r) => r.artists?.name && r.artists.name !== UNKNOWN_RECORDING_ARTIST)
    .map((r) => ({
      "@type": "MusicRecording",
      byArtist: { "@type": "MusicGroup", name: r.artists!.name },
      ...(r.year ? { datePublished: String(r.year) } : {}),
    }));
  const genre = songTagNames(song.song_tags, "genre");
  return {
    "@context": "https://schema.org",
    "@type": "MusicComposition",
    name: song.title,
    url,
    ...(alternateName.length ? { alternateName } : {}),
    ...(composer.length ? { composer } : {}),
    ...(lyricist.length ? { lyricist } : {}),
    ...(song.year_written && (song.year_written_precision ?? "exact") === "exact" ? { dateCreated: String(song.year_written) } : {}),
    ...(recordedAs.length ? { recordedAs } : {}),
    ...(genre.length ? { genre } : {}),
  };
}
