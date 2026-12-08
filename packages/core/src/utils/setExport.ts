import { cardRowText, songSubtitleText, type SongCardData } from './songSubtitle';

// What a set's PDF and CSV can include, in the order both show them. Leaders and
// notes are for the set's owner and collaborators only.
export const SET_EXPORT_FIELDS = [
  { key: 'subtitle', label: 'Subtitle', collaboratorsOnly: false },
  { key: 'key', label: 'Key', collaboratorsOnly: false },
  { key: 'tonality', label: 'Tonality', collaboratorsOnly: false },
  { key: 'songwriters', label: 'Songwriters', collaboratorsOnly: false },
  { key: 'leader', label: 'Leader', collaboratorsOnly: true },
  { key: 'notes', label: 'Notes', collaboratorsOnly: true },
] as const;

export type SetExportField = (typeof SET_EXPORT_FIELDS)[number]['key'];

type Named = { people?: { name?: string | null } | null };

// A set song's Subtitle and Songwriters as the set page shows them: the card's
// line under the title and its writers in brackets ("Words: C. Wesley · Music: R. Prichard").
export function setSongExportText(song: {
  title: string;
  display_artist?: string | null;
  byline?: string | null;
  card?: SongCardData | null;
  song_productions?: { productions?: { name?: string | null } | null }[] | null;
  song_composers?: Named[] | null;
  song_lyricists?: Named[] | null;
}): { subtitle: string | null; songwriters: string } {
  const productions = (song.song_productions ?? []).map((sp) => sp.productions?.name).filter(Boolean) as string[];
  if (song.card) {
    const row = cardRowText({ title: song.title, displayArtist: song.display_artist ?? null, productions, card: song.card });
    return { subtitle: row.line || null, songwriters: row.writers };
  }
  const people = [...(song.song_composers ?? []), ...(song.song_lyricists ?? [])]
    .map((p) => p.people?.name)
    .filter(Boolean) as string[];
  return { subtitle: songSubtitleText(productions, song.byline), songwriters: [...new Set(people)].join(', ') };
}
