// The "stuck song" game: each play starts from the song stuck in someone's head,
// deals library songs anchored to it, and quietly learns about the player from
// what they tap, never from a form.

export type StuckAnswer = 'love' | 'know' | 'new';

export const STUCK_FEELINGS = [
  { id: 'joy', label: 'Joy', themes: ['Joy', 'Celebration', 'Dancing', 'Humor'] },
  { id: 'pumped', label: 'Pumps me up', themes: ['Rebellion', 'Freedom', 'Courage', 'Pride', 'Dancing'] },
  { id: 'calm', label: 'Calms me down', themes: ['Peace', 'Nature', 'Spirituality', 'Home'] },
  { id: 'cry', label: 'Makes me cry', themes: ['Loss', 'Heartbreak', 'Longing', 'Loneliness', 'Death'] },
  { id: 'memory', label: 'Brings back a memory', themes: ['Nostalgia', 'Memory', 'Youth', 'Childhood', 'Home'] },
  { id: 'close', label: 'Makes me feel close to someone', themes: ['Love', 'Romance', 'Friendship', 'Family'] },
] as const;
export type StuckFeeling = (typeof STUCK_FEELINGS)[number]['id'];

// Where someone was in life when a song was everywhere: an age range.
export const STUCK_STAGES = [
  { id: 'home', label: 'Growing up at home', ages: [4, 11] },
  { id: 'middle', label: 'Middle school', ages: [11, 14] },
  { id: 'high', label: 'High school', ages: [14, 18] },
  { id: 'college', label: 'College or my early twenties', ages: [18, 24] },
  { id: 'adult', label: 'Working, raising a family', ages: [24, 60] },
  { id: 'now', label: "It's new to me", ages: null },
] as const;
export type StuckStage = (typeof STUCK_STAGES)[number]['id'];

export const STUCK_SOURCES = [
  { id: 'parents', label: 'Music my parents listened to' },
  { id: 'screen', label: 'Films and shows' },
  { id: 'radio', label: 'The radio' },
  { id: 'tiktok', label: 'TikTok and YouTube' },
  { id: 'school', label: 'School' },
  { id: 'camp', label: 'Camp' },
  { id: 'faith', label: 'Faith community' },
  { id: 'holidays', label: 'Holidays and family' },
  { id: 'choir', label: 'Choir, band or a cappella' },
  { id: 'friends', label: 'Friends' },
] as const;
export type StuckSource = (typeof STUCK_SOURCES)[number]['id'];

export type CatalogSong = { id: string; title: string; artist: string | null; year: number | null; genres: string[]; themes: string[]; folk: boolean };
export type StuckReason = 'artist' | 'genre' | 'feeling' | 'years' | 'folk';
export type StuckCard = { id: string; title: string; artist: string | null; year: number | null; genres: string[]; reason: StuckReason; answer?: StuckAnswer };
export type StuckPlay = {
  at: string;
  song: { id: string | null; title: string; artist: string | null; year: number | null; genres: string[] };
  feeling?: StuckFeeling;
  stage?: StuckStage;
  source?: StuckSource;
  cards: StuckCard[];
};

const firstArtist = (a: string | null) => (a ?? '').split(/,| & | and | feat\.? /i)[0].trim().toLowerCase();
const themesFor = (feeling?: StuckFeeling): readonly string[] => STUCK_FEELINGS.find((f) => f.id === feeling)?.themes ?? [];

// Genres for a song we don't have yet, borrowed from the artist's songs we do have.
export function artistGenres(catalog: CatalogSong[], artist: string | null): string[] {
  const a = firstArtist(artist);
  if (!a) return [];
  const counts = new Map<string, number>();
  for (const s of catalog) if (firstArtist(s.artist) === a) for (const g of s.genres) counts.set(g, (counts.get(g) ?? 0) + 1);
  return [...counts.entries()].sort((x, y) => y[1] - x[1]).map(([g]) => g);
}

export type StuckAnchor = { id: string | null; artist: string | null; year: number | null; genres: string[]; feeling?: StuckFeeling; liked?: string[]; exclude?: string[] };

// Deal songs that sit close to the stuck song: same artist, same kind of music, same
// feeling, same years. The last card is always a folk song that does the same thing.
export function dealAnchored(catalog: CatalogSong[], anchor: StuckAnchor, count = 8, rand: () => number = Math.random): StuckCard[] {
  const skip = new Set([...(anchor.exclude ?? []), ...(anchor.id ? [anchor.id] : [])]);
  const themes = themesFor(anchor.feeling);
  const artist = firstArtist(anchor.artist);
  const scored = catalog
    .filter((s) => !skip.has(s.id))
    .map((s) => {
      const parts: [StuckReason, number][] = [];
      if (artist && firstArtist(s.artist) === artist) parts.push(['artist', 3]);
      const shared = s.genres.filter((g) => anchor.genres.includes(g)).length;
      if (shared) parts.push(['genre', Math.min(shared, 2) * 2]);
      if (themes.length && s.themes.some((t) => themes.includes(t))) parts.push(['feeling', 2]);
      if (anchor.year && s.year) {
        const dy = Math.abs(anchor.year - s.year);
        if (dy <= 5) parts.push(['years', 2]);
        else if (dy <= 12) parts.push(['years', 1]);
        else if (dy > 25) parts.push(['years', -1]);
      }
      const liked = s.genres.some((g) => anchor.liked?.includes(g)) ? 1 : 0;
      const best = parts.find((p) => p[0] === 'artist') ?? parts.filter((p) => p[1] > 0).sort((a, b) => b[1] - a[1])[0];
      return { s, score: parts.reduce((n, p) => n + p[1], 0) + liked + rand() * 1.5, reason: best?.[0] };
    })
    .filter((x) => x.reason && x.score >= 2.5)
    .sort((a, b) => b.score - a.score);

  const toCard = (s: CatalogSong, reason: StuckReason): StuckCard => ({ id: s.id, title: s.title, artist: s.artist, year: s.year, genres: s.genres, reason });
  const cards = scored.filter((x) => !x.s.folk).slice(0, count - 1).map((x) => toCard(x.s, x.reason!));
  const taken = new Set(cards.map((c) => c.id));
  const folk = catalog.filter((s) => s.folk && !skip.has(s.id) && !taken.has(s.id));
  const sameFeeling = folk.filter((s) => s.themes.some((t) => themes.includes(t)));
  const pool = sameFeeling.length ? sameFeeling : folk;
  if (pool.length) cards.push(toCard(pool[Math.floor(rand() * pool.length)], 'folk'));
  return cards;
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
  // Birth year: a "where were you" answer is a strong clue; a loved song from 1950 on is a weak one,
  // since the songs people love most tend to be from their teens and twenties.
  const clues: { from: number; to: number; w: number }[] = [];
  for (const p of plays) {
    const stage = STUCK_STAGES.find((s) => s.id === p.stage);
    if (p.song.year && stage?.ages) clues.push({ from: p.song.year - stage.ages[1], to: p.song.year - stage.ages[0], w: 3 });
    if (p.song.year && p.song.year >= 1950 && p.feeling) clues.push({ from: p.song.year - 25, to: p.song.year - 8, w: 1 });
    for (const c of p.cards) if (c.answer === 'love' && c.year && c.year >= 1950) clues.push({ from: c.year - 25, to: c.year - 8, w: 1 });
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
    const top = scores.filter(([, s]) => s === best && s > 0).map(([y]) => y);
    if (top.length) birth = { from: top[0], to: top[top.length - 1], clues: clues.filter((c) => c.w === 3).length };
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

// Ask about whatever the game knows least, one gentle question per play.
export function nextQuestion(profile: StuckProfile, songYear: number | null): 'stage' | 'source' {
  if (!songYear) return 'source';
  const ageClues = profile.birth?.clues ?? 0;
  const sourceClues = profile.sources.reduce((n, s) => n + s.count, 0);
  return ageClues <= sourceClues ? 'stage' : 'source';
}

const yearsLabel = (b: NonNullable<StuckProfile['birth']>) => (b.from === b.to ? `${b.from}` : `${b.from}–${b.to}`);

// What this play added, in plain words.
export function whatChanged(before: StuckProfile, after: StuckProfile): string[] {
  const out: string[] = [];
  if (after.birth && !before.birth) out.push(`First guess at your age: born around ${yearsLabel(after.birth)}`);
  else if (after.birth && before.birth) {
    const was = before.birth.to - before.birth.from;
    const now = after.birth.to - after.birth.from;
    if (after.birth.from !== before.birth.from || after.birth.to !== before.birth.to) {
      out.push(now < was ? `Narrowed your age: born ${yearsLabel(before.birth)} → ${yearsLabel(after.birth)}` : `Rethought your age: born ${yearsLabel(before.birth)} → ${yearsLabel(after.birth)}`);
    }
  }
  const topBefore = before.genres.slice(0, 3).map((x) => x.name);
  const topAfter = after.genres.slice(0, 3).map((x) => x.name);
  for (const name of topAfter) if (!topBefore.includes(name)) out.push(`${name} is now one of your top kinds of music`);
  const newSource = after.sources.find((s) => !before.sources.some((b) => b.id === s.id));
  if (newSource) out.push(`A new place your songs come from: ${STUCK_SOURCES.find((s) => s.id === newSource.id)!.label.toLowerCase()}`);
  const newFeeling = after.feelings.find((f) => !before.feelings.some((b) => b.id === f.id));
  if (newFeeling) out.push(`A new feeling in your songbook: ${STUCK_FEELINGS.find((f) => f.id === newFeeling.id)!.label.toLowerCase()}`);
  return out;
}
