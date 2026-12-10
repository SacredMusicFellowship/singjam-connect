// The "stuck song" game: each play starts from the song stuck in someone's head,
// deals library songs anchored to it, and quietly learns about the player from
// what they tap, never from a form.

export type StuckAnswer = 'love' | 'know' | 'new';
export type StuckConfidence = 'lead' | 'support' | 'learn';

export const STUCK_FEELINGS = [
  { id: 'joy', label: 'Joy', themes: ['Joy', 'Celebration', 'Dancing', 'Humor'] },
  { id: 'pumped', label: 'Pumps me up', themes: ['Rebellion', 'Freedom', 'Courage', 'Pride', 'Dancing'] },
  { id: 'calm', label: 'Calms me down', themes: ['Peace', 'Nature', 'Spirituality', 'Home'] },
  { id: 'cry', label: 'Makes me cry', themes: ['Loss', 'Heartbreak', 'Longing', 'Loneliness', 'Death'] },
  { id: 'memory', label: 'Brings back a memory', themes: ['Nostalgia', 'Memory', 'Youth', 'Childhood', 'Home'] },
  { id: 'close', label: 'Makes me feel close to someone', themes: ['Love', 'Romance', 'Friendship', 'Family'] },
] as const;
export type StuckFeeling = (typeof STUCK_FEELINGS)[number]['id'];

// "How do you know this song?" A school answer for a song with a popular moment
// says how old they were then; parents, the radio and TikTok hint more loosely.
export const STUCK_SOURCES = [
  { id: 'parents', label: 'Music my parents listened to', ages: [-40, -15], weight: 1 },
  { id: 'radio', label: 'The radio', ages: [8, 35], weight: 1 },
  { id: 'tiktok', label: 'TikTok and YouTube', ages: [8, 30], weight: 1 },
  { id: 'screen', label: 'Films and shows', ages: null, weight: 0 },
  { id: 'elementary', label: 'Elementary school', ages: [5, 11], weight: 3 },
  { id: 'middle', label: 'Middle school', ages: [11, 14], weight: 3 },
  { id: 'high', label: 'High school', ages: [14, 18], weight: 3 },
  { id: 'camp', label: 'Camp', ages: null, weight: 0 },
  { id: 'faith', label: 'Faith community', ages: null, weight: 0 },
  { id: 'holidays', label: 'Holidays and family', ages: null, weight: 0 },
  { id: 'choir', label: 'Choir, band or a cappella', ages: null, weight: 0 },
] as const;
export type StuckSource = (typeof STUCK_SOURCES)[number]['id'];

export const STUCK_CONFIDENCE = [
  { id: 'lead', label: 'I could lead it' },
  { id: 'support', label: 'I can sing along' },
  { id: 'learn', label: "I'm still learning it" },
] as const;

// Songs that belong to no particular year: a date says nothing about when someone learned them.
const TIMELESS_FORMS = ['Hymn', 'Carol', 'Shanty', 'Sea song', 'Round / Canon', 'Lullaby', 'Action song', 'Singing game', 'Ilahi', 'Freedom song', 'Call and response', 'Lament'];
// Folk isn't here: a folk song with a hit record (Fast Car, Country Roads) had its moment.
const TIMELESS_GENRES = ['Spiritual', 'Sacred', "Children's Music"];
// Genres so wide that sharing one says little.
const BROAD_GENRES = ['Folk', 'Pop', 'Rock', 'Classic Rock'];
// Cultures most of the library shares.
const COMMON_CULTURES = ['American', 'English'];

export function isTimeless(s: { genres: string[]; forms: string[]; recordingYear: number | null; writtenYear: number | null }): boolean {
  if (s.forms.some((f) => TIMELESS_FORMS.includes(f))) return true;
  if (s.genres.some((g) => TIMELESS_GENRES.includes(g))) return true;
  if (!s.recordingYear) return true;
  return !!s.writtenYear && s.recordingYear - s.writtenYear > 20;
}

export type CatalogSong = {
  id: string;
  title: string;
  artist: string | null;
  /** The year it was everywhere; null for a timeless song. */
  year: number | null;
  timeless: boolean;
  genres: string[];
  themes: string[];
  forms: string[];
  cultures: string[];
  occasions: string[];
  communities: string[];
  /** How many members have it in their repertoire: songs people know make better cards. */
  known?: number;
};
export type StuckReason = 'artist' | 'form' | 'occasion' | 'culture' | 'genre' | 'years' | 'folk' | 'decade';
export type StuckCard = { id: string; title: string; artist: string | null; year: number | null; genres: string[]; reason: StuckReason; because?: string; answer?: StuckAnswer };
export type StuckPlay = {
  at: string;
  song: { id: string | null; title: string; artist: string | null; year: number | null; timeless?: boolean; genres: string[] };
  source?: StuckSource;
  feeling?: StuckFeeling;
  confidence?: StuckConfidence;
  cards: StuckCard[];
};

const firstArtist = (a: string | null) => (a ?? '').split(/,| & | and | feat\.? /i)[0].trim().toLowerCase();
const overlap = (a: string[], b: readonly string[]) => a.filter((x) => b.includes(x));
const fame = (s: CatalogSong) => Math.min(3, Math.log2(1 + (s.known ?? 0)));

// Genres for a song we don't have yet, borrowed from the artist's songs we do have.
export function artistGenres(catalog: CatalogSong[], artist: string | null): string[] {
  const a = firstArtist(artist);
  if (!a) return [];
  const counts = new Map<string, number>();
  for (const s of catalog) if (firstArtist(s.artist) === a) for (const g of s.genres) counts.set(g, (counts.get(g) ?? 0) + 1);
  return [...counts.entries()].sort((x, y) => y[1] - x[1]).map(([g]) => g);
}

export type StuckAnchor = {
  id: string | null;
  artist: string | null;
  year: number | null;
  timeless: boolean;
  genres: string[];
  forms?: string[];
  cultures?: string[];
  occasions?: string[];
  communities?: string[];
  source?: StuckSource;
  liked?: string[];
  probe?: number[];
  exclude?: string[];
};

const SOURCE_OCCASIONS: Partial<Record<StuckSource, string[]>> = { camp: ['Summer camp', 'Campfire'] };

// Deal songs that sit close to the stuck song: same artist, same form (shanty,
// hymn, round), same occasion or culture, then genre and years. Years count only
// when both songs had a popular moment. A song with a popular moment also gets
// one folk song, and a card or two from decades we know nothing about yet.
export function dealAnchored(catalog: CatalogSong[], anchor: StuckAnchor, count = 8, rand: () => number = Math.random): StuckCard[] {
  const skip = new Set([...(anchor.exclude ?? []), ...(anchor.id ? [anchor.id] : [])]);
  const artist = firstArtist(anchor.artist);
  const occasions = [...(anchor.occasions ?? []), ...((anchor.source && SOURCE_OCCASIONS[anchor.source]) ?? [])];
  const cultures = (anchor.cultures ?? []).filter((c) => !COMMON_CULTURES.includes(c));
  const scored = catalog
    .filter((s) => !skip.has(s.id))
    .map((s) => {
      const parts: [StuckReason, number, string?][] = [];
      if (artist && firstArtist(s.artist) === artist) parts.push(['artist', 4]);
      const form = overlap(s.forms, anchor.forms ?? [])[0];
      if (form) parts.push(['form', 4, form]);
      const occasion = overlap(s.occasions, occasions)[0];
      if (occasion) parts.push(['occasion', 2, occasion]);
      const culture = overlap(s.cultures, cultures)[0];
      if (culture) parts.push(['culture', 2, culture]);
      if (anchor.source === 'faith' && s.communities.length && (!anchor.communities?.length || overlap(s.communities, anchor.communities).length)) parts.push(['occasion', 2]);
      const g = overlap(s.genres, anchor.genres).reduce((n, x) => n + (BROAD_GENRES.includes(x) ? 1 : 2), 0);
      if (g) parts.push(['genre', Math.min(g, 4)]);
      if (!anchor.timeless && anchor.year && s.year) {
        const dy = Math.abs(anchor.year - s.year);
        if (dy <= 5) parts.push(['years', 2]);
        else if (dy <= 12) parts.push(['years', 1]);
        else if (dy > 25) parts.push(['years', -2]);
      }
      if (!anchor.timeless && s.timeless) parts.push(['years', -3]);
      const liked = overlap(s.genres, anchor.liked ?? []).length ? 1 : 0;
      const best = parts.find((p) => p[0] === 'artist') ?? parts.filter((p) => p[1] > 0).sort((a, b) => b[1] - a[1])[0];
      return { s, score: parts.reduce((n, p) => n + p[1], 0) + liked + fame(s) + rand() * 1.5, reason: best?.[0], because: best?.[2] };
    })
    .filter((x) => x.reason && x.score - fame(x.s) >= 2)
    .sort((a, b) => b.score - a.score);

  const toCard = (s: CatalogSong, reason: StuckReason, because?: string): StuckCard => ({ id: s.id, title: s.title, artist: s.artist, year: s.year, genres: s.genres, reason, ...(because ? { because } : {}) });
  if (anchor.timeless) return scored.slice(0, count).map((x) => toCard(x.s, x.reason!, x.because));

  const probes = (anchor.probe ?? []).slice(0, 2);
  const cards = scored.slice(0, count - 1 - probes.length).map((x) => toCard(x.s, x.reason!, x.because));
  const taken = new Set([...skip, ...cards.map((c) => c.id)]);
  for (const decade of probes) {
    const pool = catalog
      .filter((s) => !taken.has(s.id) && s.year && s.year >= decade && s.year < decade + 10)
      .map((s) => ({ s, score: overlap(s.genres, [...anchor.genres, ...(anchor.liked ?? [])]).length + fame(s) + rand() }))
      .sort((a, b) => b.score - a.score);
    if (pool[0]) { cards.push(toCard(pool[0].s, 'decade')); taken.add(pool[0].s.id); }
  }
  const folk = catalog
    .filter((s) => s.timeless && !taken.has(s.id) && s.genres.includes('Folk'))
    .map((s) => ({ s, score: fame(s) + rand() * 2 }))
    .sort((a, b) => b.score - a.score);
  if (folk[0]) cards.push(toCard(folk[0].s, 'folk'));
  return cards;
}

// Decades from 1950 on with the fewest answered cards, to deal one song from each.
export function probeDecades(plays: StuckPlay[], nowYear: number, skipYear: number | null, n = 2): number[] {
  const counts = new Map<number, number>();
  for (let d = 1950; d <= nowYear; d += 10) counts.set(d, 0);
  for (const p of plays) for (const c of p.cards) if (c.answer && c.year) {
    const d = Math.floor(c.year / 10) * 10;
    if (counts.has(d)) counts.set(d, counts.get(d)! + 1);
  }
  const own = skipYear ? Math.floor(skipYear / 10) * 10 : null;
  return [...counts.entries()].filter(([d]) => d !== own).sort((a, b) => a[1] - b[1] || a[0] - b[0]).slice(0, n).map(([d]) => d);
}

export type StuckProfile = {
  plays: number;
  birth: { from: number; to: number; clues: number } | null;
  genres: { name: string; score: number }[];
  feelings: { id: StuckFeeling; count: number }[];
  sources: { id: StuckSource; count: number }[];
  hitRates: number[];
};

const tally = <T extends string>(xs: (T | undefined)[]) => {
  const m = new Map<T, number>();
  for (const x of xs) if (x) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([id, count]) => ({ id, count }));
};

// Everything the game has picked up, worked out again from the plays each time.
export function inferPlayer(plays: StuckPlay[], nowYear: number): StuckProfile {
  // Birth year, only from songs that had a popular moment: how they knew the stuck song,
  // and the dealt songs they love (most loved songs are from someone's teens and twenties)
  // or simply know.
  const clues: { from: number; to: number; w: number }[] = [];
  for (const p of plays) {
    const src = STUCK_SOURCES.find((s) => s.id === p.source);
    if (p.song.year && !p.song.timeless && src?.ages) clues.push({ from: p.song.year - src.ages[1], to: p.song.year - src.ages[0], w: src.weight });
    for (const c of p.cards) {
      if (!c.year) continue;
      if (c.answer === 'love') clues.push({ from: c.year - 25, to: c.year - 8, w: 1 });
      if (c.answer === 'know') clues.push({ from: c.year - 45, to: c.year - 3, w: 0.5 });
    }
  }
  let birth: StuckProfile['birth'] = null;
  if (clues.length) {
    let best = 0;
    const scores: [number, number][] = [];
    for (let y = 1925; y <= nowYear - 6; y++) {
      const s = clues.reduce((n, c) => (y >= c.from && y <= c.to ? n + c.w : n), 0);
      scores.push([y, s]);
      best = Math.max(best, s);
    }
    // Every year close to the best, so clues that disagree keep the range wide instead of landing on one year.
    const top = scores.filter(([, s]) => s > 0 && s >= best - 1).map(([y]) => y);
    if (top.length && top[top.length - 1] - top[0] <= 20) birth = { from: top[0], to: top[top.length - 1], clues: clues.length };
  }

  const g = new Map<string, number>();
  const add = (names: string[], w: number) => names.forEach((n) => g.set(n, (g.get(n) ?? 0) + w));
  for (const p of plays) {
    add(p.song.genres, 3);
    for (const c of p.cards) add(c.genres, c.answer === 'love' ? 2 : c.answer === 'know' ? 1 : c.answer === 'new' ? -0.5 : 0);
  }
  const genres = [...g.entries()].filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).map(([name, score]) => ({ name, score }));

  const hitRates = plays.map((p) => {
    const answered = p.cards.filter((c) => c.answer);
    return answered.length ? answered.filter((c) => c.answer !== 'new').length / answered.length : 0;
  });

  return { plays: plays.length, birth, genres, feelings: tally(plays.map((p) => p.feeling)), sources: tally(plays.map((p) => p.source)), hitRates };
}

const yearsLabel = (b: NonNullable<StuckProfile['birth']>) => (b.from === b.to ? `${b.from}` : `${b.from}–${b.to}`);

// What this play added, in plain words.
export function whatChanged(before: StuckProfile, after: StuckProfile): string[] {
  const out: string[] = [];
  if (after.birth && !before.birth) out.push(`First guess at your age: born around ${yearsLabel(after.birth)}`);
  else if (after.birth && before.birth && (after.birth.from !== before.birth.from || after.birth.to !== before.birth.to)) {
    const narrower = after.birth.to - after.birth.from < before.birth.to - before.birth.from;
    out.push(`${narrower ? 'Narrowed' : 'Rethought'} your age: born ${yearsLabel(before.birth)} → ${yearsLabel(after.birth)}`);
  }
  const topBefore = before.genres.slice(0, 3).map((x) => x.name);
  for (const { name } of after.genres.slice(0, 3)) if (!topBefore.includes(name)) out.push(`${name} is now one of your top kinds of music`);
  const newSource = after.sources.find((s) => !before.sources.some((b) => b.id === s.id));
  if (newSource) out.push(`A new place your songs come from: ${STUCK_SOURCES.find((s) => s.id === newSource.id)!.label.toLowerCase()}`);
  const newFeeling = after.feelings.find((f) => !before.feelings.some((b) => b.id === f.id));
  if (newFeeling) out.push(`A new feeling in your songbook: ${STUCK_FEELINGS.find((f) => f.id === newFeeling.id)!.label.toLowerCase()}`);
  return out;
}
