// A new artist's name as typed, tidied: spaces collapsed, and capitalised when
// typed in one case ("mara quill", "MARA QUILL" → "Mara Quill"). Mixed case is
// left as typed ("McCrary", "DeVille" are deliberate), and so is a one-word
// all-caps name ("ABBA", "U2"). Spotify's spelling is checked before this.
export function tidyArtistName(name: string): string {
  const clean = name.trim().replace(/\s+/g, " ");
  const lower = clean === clean.toLowerCase();
  const upper = clean === clean.toUpperCase();
  if (clean.toLowerCase() === clean.toUpperCase()) return clean;
  if (!lower && !(upper && clean.includes(" "))) return clean;
  return clean.toLowerCase().replace(/(^|[\s\-'’(/])(\p{L})/gu, (_, sep: string, letter: string) => sep + letter.toUpperCase());
}
