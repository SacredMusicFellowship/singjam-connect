export type PlaySong = { slug: string; label: string };

export type PlaySource = { id: string; name: string; place: string; songs: PlaySong[] };

export type PlayEra = { year: number; name: string; songs: PlaySong[] };

export type PlayRiddle = { clue: string; answer: string; others: string[]; source: string };

export type PlayGrow = PlaySong & { why: string; source: string; faith?: boolean };

export type PlayAnswer = 'love' | 'know' | 'new';

export type PlayCard = PlaySong & { from: string };

export const PLAY_SOURCES: PlaySource[] = [
  { id: 'growing', name: 'Growing up', place: 'growing up', songs: [
    { slug: 'over-the-rainbow-harold-arlen-yip-harburg', label: 'Judy Garland' },
    { slug: 'down-by-the-bay-traditional-american', label: 'Raffi' },
    { slug: 'baby-beluga-debi-pike-raffi', label: 'Raffi' },
    { slug: 'dream-a-little-dream-of-me-fabian-andre-gus-kahn-wilbur-schwandt', label: 'The Mamas & the Papas' },
    { slug: 'sweet-baby-james-james-taylor', label: 'James Taylor' },
    { slug: 'this-little-light-of-mine-traditional-african-american', label: 'Spiritual' },
  ] },
  { id: 'screen', name: 'Films and shows', place: 'films and shows', songs: [
    { slug: 'my-favorite-things-oscar-hammerstein-ii-richard-rodgers', label: 'The Sound of Music' },
    { slug: 'can-you-feel-the-love-tonight-elton-john-tim-rice', label: 'The Lion King' },
    { slug: 'rainbow-connection-kenneth-ascher-paul-williams', label: 'The Muppet Movie' },
    { slug: 'part-of-your-world-alan-menken-howard-ashman', label: 'The Little Mermaid' },
    { slug: 'edelweiss-oscar-hammerstein-ii-richard-rodgers', label: 'The Sound of Music' },
    { slug: 'colors-of-the-wind-alan-menken-stephen-schwartz', label: 'Pocahontas' },
  ] },
  { id: 'radio', name: 'The radio', place: 'the radio', songs: [
    { slug: 'cant-help-falling-in-love-george-david-weiss-hugo-peretti-luigi-creatore', label: 'Elvis Presley · 1961' },
    { slug: 'with-a-little-help-from-my-friends-john-lennon-paul-mccartney', label: 'The Beatles · 1967' },
    { slug: 'dreams-stevie-nicks', label: 'Fleetwood Mac · 1977' },
    { slug: 'fast-car-tracy-chapman', label: 'Tracy Chapman · 1988' },
    { slug: 'ironic-alanis-morissette-glen-ballard', label: 'Alanis Morissette · 1995' },
    { slug: 'pink-pony-club-chappell-roan-dan-nigro', label: 'Chappell Roan · 2020' },
  ] },
  { id: 'church', name: 'Church', place: 'church', songs: [
    { slug: 'down-to-the-river-to-pray-traditional-appalachian', label: 'Alison Krauss' },
    { slug: 'ill-fly-away-albert-e-brumley', label: 'Alison Krauss & Gillian Welch' },
    { slug: 'swing-low-sweet-chariot-traditional-african-american', label: 'Spiritual' },
    { slug: 'wade-in-the-water-traditional-african-american', label: 'Spiritual' },
    { slug: 'amazing-grace-john-newton-traditional-english', label: 'Hymn' },
    { slug: 'this-little-light-of-mine-traditional-african-american', label: 'Spiritual' },
  ] },
  { id: 'camp', name: 'Camp and campfire', place: 'camp', songs: [
    { slug: 'make-new-friends-traditional', label: 'Round' },
    { slug: 'have-you-seen-the-ghost-of-john-traditional', label: 'Round' },
    { slug: 'home-on-the-range-brewster-m-higley-daniel-e-kelley', label: 'Cowboy song' },
    { slug: 'shenandoah-traditional', label: 'Folk song' },
    { slug: 'a-ram-sam-sam-traditional', label: 'Action song' },
    { slug: 'aint-gonna-let-nobody-turn-me-around-traditional', label: 'Freedom song' },
  ] },
  { id: 'shabbat', name: 'Shabbat and holidays', place: 'Shabbat and holidays', songs: [
    { slug: 'ocho-kandelikas-flory-jagoda', label: 'Hanukkah' },
    { slug: 'oh-hanukkah-traditional', label: 'Hanukkah' },
    { slug: 'sevivon-sov-sov-sov-traditional-israeli', label: 'Hanukkah' },
    { slug: 'binas-niggun-joey-weisenberg', label: 'Joey Weisenberg' },
    { slug: 'miriams-song-debbie-friedman', label: 'Debbie Friedman' },
    { slug: 'light-one-candle-peter-yarrow', label: 'Peter, Paul and Mary' },
  ] },
  { id: 'sea', name: 'Irish and sea songs', place: 'Irish and sea songs', songs: [
    { slug: 'the-drunken-sailor-traditional-irish', label: 'Shanty' },
    { slug: 'the-irish-rover-traditional-irish', label: 'The Pogues' },
    { slug: 'northwest-passage-stan-rogers', label: 'Stan Rogers' },
    { slug: 'the-rocky-road-to-dublin-d-k-gavan', label: 'The Dubliners' },
    { slug: 'barretts-privateers-stan-rogers', label: 'Stan Rogers' },
    { slug: 'a-roving-traditional', label: 'Shanty' },
  ] },
  { id: 'march', name: 'Marches and picket lines', place: 'marches', songs: [
    { slug: 'we-shall-overcome-charles-albert-tindley-frank-hamilton-guy-carawan', label: 'Freedom song' },
    { slug: 'we-shall-not-be-moved-traditional-african-american', label: 'Freedom song' },
    { slug: '9-to-5-dolly-parton', label: 'Dolly Parton' },
    { slug: 'sixteen-tons-merle-travis', label: 'Merle Travis' },
    { slug: 'aint-gonna-let-nobody-turn-me-around-traditional', label: 'Freedom song' },
    { slug: 'this-little-light-of-mine-traditional-african-american', label: 'Spiritual' },
  ] },
  { id: 'sufi', name: 'Sufi gatherings', place: 'Sufi gatherings', songs: [
    { slug: 'tasdi-rahmet-deryasi-traditional-yunus-emre', label: 'Ilahi' },
    { slug: 'omrun-bitirmis-virane-miyem-abdullah-el-ferec-muzaffer-ozak', label: 'Ilahi' },
    { slug: 'severim-ben-seni-traditional-yunus-emre', label: 'Ilahi' },
    { slug: 'alemler-nura-gark-oldu-traditional-yunus-emre', label: 'Ilahi' },
    { slug: 'allah-diyelim-daim-mevla-gorelim-neyler-fehmi-tokay-yunus-emre', label: 'Ilahi' },
    { slug: 'ask-bezirgani-sermaye-cani-traditional-yunus-emre', label: 'Ilahi' },
  ] },
];

export const PLAY_ERAS: PlayEra[] = [
  { year: 1950, name: '1950s or before', songs: [
    { slug: 'over-the-rainbow-harold-arlen-yip-harburg', label: 'Judy Garland' },
    { slug: 'mr-sandman-pat-ballard', label: 'The Chordettes' },
    { slug: 'home-on-the-range-brewster-m-higley-daniel-e-kelley', label: 'Cowboy song' },
    { slug: 'cant-help-falling-in-love-george-david-weiss-hugo-peretti-luigi-creatore', label: 'Elvis Presley' },
  ] },
  { year: 1960, name: '1960s', songs: [
    { slug: 'my-favorite-things-oscar-hammerstein-ii-richard-rodgers', label: 'Julie Andrews' },
    { slug: 'with-a-little-help-from-my-friends-john-lennon-paul-mccartney', label: 'The Beatles' },
    { slug: 'sittin-on-the-dock-of-the-bay-otis-redding-steve-cropper', label: 'Otis Redding' },
    { slug: 'california-dreamin-john-phillips-michelle-phillips', label: 'The Mamas & the Papas' },
  ] },
  { year: 1970, name: '1970s', songs: [
    { slug: 'dreams-stevie-nicks', label: 'Fleetwood Mac' },
    { slug: 'aint-no-sunshine-bill-withers', label: 'Bill Withers' },
    { slug: 'take-me-home-country-roads-bill-danoff-john-denver-taffy-nivert', label: 'John Denver' },
    { slug: 'i-will-survive-dino-fekaris-freddie-perren', label: 'Gloria Gaynor' },
  ] },
  { year: 1980, name: '1980s', songs: [
    { slug: 'fast-car-tracy-chapman', label: 'Tracy Chapman' },
    { slug: 'everybody-wants-to-rule-the-world-chris-hughes-ian-stanley-roland-orzabal', label: 'Tears for Fears' },
    { slug: 'under-the-sea-alan-menken-howard-ashman', label: 'The Little Mermaid' },
    { slug: 'hallelujah-leonard-cohen', label: 'Leonard Cohen' },
  ] },
  { year: 1990, name: '1990s', songs: [
    { slug: 'zombie-dolores-oriordan', label: 'The Cranberries' },
    { slug: 'ironic-alanis-morissette-glen-ballard', label: 'Alanis Morissette' },
    { slug: 'kiss-me-matt-slocum', label: 'Sixpence None the Richer' },
    { slug: 'can-you-feel-the-love-tonight-elton-john-tim-rice', label: 'The Lion King' },
  ] },
  { year: 2000, name: '2000s', songs: [
    { slug: 'wagon-wheel-bob-dylan-ketch-secor', label: 'Old Crow Medicine Show' },
    { slug: 'boulevard-of-broken-dreams-billie-joe-armstrong-mike-dirnt-tre-cool', label: 'Green Day' },
    { slug: 'galway-girl-steve-earle', label: 'Steve Earle' },
    { slug: 'i-and-love-and-you-bob-crawford-scott-avett-seth-avett', label: 'The Avett Brothers' },
  ] },
  { year: 2010, name: '2010s or later', songs: [
    { slug: 'pink-pony-club-chappell-roan-dan-nigro', label: 'Chappell Roan' },
    { slug: 'shape-of-you-ed-sheeran-johnny-mcdaid-kandi-burruss', label: 'Ed Sheeran' },
    { slug: 'call-me-maybe-carly-rae-jepsen-josh-ramsay-tavish-crowe', label: 'Carly Rae Jepsen' },
    { slug: 'waka-waka-this-time-for-africa-golden-sounds-john-hill-shakira', label: 'Shakira' },
  ] },
];

export const PLAY_WANTS = [
  { id: 'people', name: 'Sing with people near me' },
  { id: 'learn', name: 'Learn new songs' },
  { id: 'spirit', name: 'Grow spiritually' },
  { id: 'lead', name: 'Lead songs one day' },
] as const;

export const PLAY_GROW: PlayGrow[] = [
  { slug: 'shenandoah-traditional', label: 'Folk song', why: 'A slow river song, sung around campfires for 200 years', source: 'camp' },
  { slug: 'the-irish-rover-traditional-irish', label: 'Irish folk song', why: 'A big chorus anyone can join the second time round', source: 'sea' },
  { slug: 'we-shall-overcome-charles-albert-tindley-frank-hamilton-guy-carawan', label: 'Freedom song', why: 'Simple enough to learn in one hearing', source: 'march' },
  { slug: 'wade-in-the-water-traditional-african-american', label: 'Spiritual', why: 'Call and response: a leader sings a line, everyone answers', source: 'church', faith: true },
  { slug: 'binas-niggun-joey-weisenberg', label: 'Nigun · a wordless Hasidic melody', why: 'No words to learn, so you can join in on the first try', source: 'shabbat', faith: true },
  { slug: 'tasdi-rahmet-deryasi-traditional-yunus-emre', label: 'Ilahi · a Turkish Sufi hymn', why: 'A repeating refrain, like the rounds and hymns many people know', source: 'sufi', faith: true },
];

export const PLAY_RIDDLES: PlayRiddle[] = [
  { clue: 'A girl on a Kansas farm dreams of a place beyond the storm clouds.', answer: 'over-the-rainbow-harold-arlen-yip-harburg', others: ['rainbow-connection-kenneth-ascher-paul-williams', 'colors-of-the-wind-alan-menken-stephen-schwartz'], source: 'screen' },
  { clue: "A frog with a banjo wonders what's on the other side of the rainbow.", answer: 'rainbow-connection-kenneth-ascher-paul-williams', others: ['over-the-rainbow-harold-arlen-yip-harburg', 'part-of-your-world-alan-menken-howard-ashman'], source: 'screen' },
  { clue: 'A little white whale swims in the deep blue sea.', answer: 'baby-beluga-debi-pike-raffi', others: ['down-by-the-bay-traditional-american', 'under-the-sea-alan-menken-howard-ashman'], source: 'growing' },
  { clue: "Sailors ask what they should do with a shipmate who's had too much.", answer: 'the-drunken-sailor-traditional-irish', others: ['the-irish-rover-traditional-irish', 'barretts-privateers-stan-rogers'], source: 'sea' },
  { clue: 'Eight little candles, counted one by one in Ladino.', answer: 'ocho-kandelikas-flory-jagoda', others: ['oh-hanukkah-traditional', 'sevivon-sov-sov-sov-traditional-israeli'], source: 'shabbat' },
  { clue: 'A working day, from the first cup of coffee to clocking out, under a boss who takes the credit.', answer: '9-to-5-dolly-parton', others: ['sixteen-tons-merle-travis', 'fast-car-tracy-chapman'], source: 'march' },
  { clue: 'A chariot swings low to carry someone home.', answer: 'swing-low-sweet-chariot-traditional-african-american', others: ['ill-fly-away-albert-e-brumley', 'wade-in-the-water-traditional-african-american'], source: 'church' },
  { clue: "A song circle's first round: keep the old friends, and make some new ones.", answer: 'make-new-friends-traditional', others: ['have-you-seen-the-ghost-of-john-traditional', 'a-ram-sam-sam-traditional'], source: 'camp' },
  { clue: 'Someone dreams of leaving a dead-end town, driving off with the one they love.', answer: 'fast-car-tracy-chapman', others: ['dreams-stevie-nicks', 'landslide-stevie-nicks'], source: 'radio' },
  { clue: 'The sea of mercy overflows, in a Turkish Sufi hymn.', answer: 'tasdi-rahmet-deryasi-traditional-yunus-emre', others: ['severim-ben-seni-traditional-yunus-emre', 'alemler-nura-gark-oldu-traditional-yunus-emre'], source: 'sufi' },
];

export const PLAY_PLACE: Record<string, string> = {
  ...Object.fromEntries(PLAY_SOURCES.map((s) => [s.id, s.place])),
  teen: 'your teenage years',
  parents: "your parents' era",
};

export function playSlugs(): string[] {
  const all = [
    ...PLAY_SOURCES.flatMap((s) => s.songs.map((x) => x.slug)),
    ...PLAY_ERAS.flatMap((e) => e.songs.map((x) => x.slug)),
    ...PLAY_GROW.map((g) => g.slug),
    ...PLAY_RIDDLES.flatMap((r) => [r.answer, ...r.others]),
  ];
  return [...new Set(all)];
}

const MAX_CARDS = 14;

export function parentEraIndex(eraIndex: number): number {
  return Math.max(0, eraIndex - 3);
}

// Teen-era songs first, two from the parents' era (about 30 years earlier),
// then two new songs from each place the player picked.
export function buildPlayDeck(eraYear: number, sources: string[], available: Set<string>): PlayCard[] {
  const deck: PlayCard[] = [];
  const add = (song: PlaySong, from: string) => {
    if (deck.length < MAX_CARDS && available.has(song.slug) && !deck.some((c) => c.slug === song.slug)) {
      deck.push({ ...song, from });
      return true;
    }
    return false;
  };
  const eraIndex = Math.max(0, PLAY_ERAS.findIndex((e) => e.year === eraYear));
  PLAY_ERAS[eraIndex].songs.forEach((s) => add(s, 'teen'));
  const parent = parentEraIndex(eraIndex);
  if (parent !== eraIndex) PLAY_ERAS[parent].songs.slice(0, 2).forEach((s) => add(s, 'parents'));
  for (const id of sources) {
    const source = PLAY_SOURCES.find((s) => s.id === id);
    if (!source) continue;
    let added = 0;
    for (const song of source.songs) {
      if (added === 2) break;
      if (add(song, id)) added++;
    }
  }
  return deck;
}

export function pickPlayRiddles(sources: string[], available: Set<string>, count = 3): PlayRiddle[] {
  const usable = PLAY_RIDDLES.filter((r) => available.has(r.answer) && r.others.every((o) => available.has(o)));
  const out: PlayRiddle[] = [];
  for (const id of sources) {
    const r = usable.find((x) => x.source === id && !out.includes(x));
    if (r && out.length < count) out.push(r);
  }
  for (const r of usable) {
    if (out.length >= count) break;
    if (!out.includes(r)) out.push(r);
  }
  return out;
}

// Curious players get songs from traditions they didn't pick: folk first,
// faith songs first only if they want to grow spiritually. Others get more
// from the places they picked.
export function pickPlayGrow(opts: { open: boolean; spirit: boolean; sources: string[]; deck: PlayCard[]; available: Set<string> }): (PlaySong & { why?: string })[] {
  const inDeck = (slug: string) => opts.deck.some((d) => d.slug === slug);
  if (opts.open) {
    const faith = (g: PlayGrow) => (g.faith ? 1 : 0);
    return PLAY_GROW
      .filter((g) => opts.available.has(g.slug) && !opts.sources.includes(g.source) && !inDeck(g.slug))
      .sort((a, b) => (opts.spirit ? faith(b) - faith(a) : faith(a) - faith(b)))
      .slice(0, 3);
  }
  const out: PlaySong[] = [];
  for (const id of opts.sources) {
    for (const song of PLAY_SOURCES.find((s) => s.id === id)?.songs ?? []) {
      if (out.length < 3 && opts.available.has(song.slug) && !inDeck(song.slug) && !out.some((o) => o.slug === song.slug)) out.push(song);
    }
  }
  return out;
}

export function summarisePlay(deck: PlayCard[], answers: Record<string, PlayAnswer>) {
  const love = deck.filter((c) => answers[c.slug] === 'love').length;
  const know = deck.filter((c) => answers[c.slug] === 'know').length;
  const byPlace = new Map<string, number>();
  for (const c of deck) {
    if (answers[c.slug] === 'love' || answers[c.slug] === 'know') byPlace.set(c.from, (byPlace.get(c.from) ?? 0) + 1);
  }
  const places = [...byPlace.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3);
  return { love, know, total: love + know, places };
}

// A song you love or know from the game goes into the repertoire as Support:
// you can sing along. Lead is never assumed from a game.
export const PLAY_SAVE_CONFIDENCE = 'support' as const;

// The song someone typed for "What's the last song that got stuck in your head?".
// id is null when it came from Spotify and isn't in the library yet.
export type PlayStuck = { id: string | null; title: string; artist: string | null; year: number | null; spotify_url: string | null };

export type PlayResult = {
  stuck?: PlayStuck;
  era: number | null;
  sources: string[];
  wants: string[];
  open: boolean | null;
  known: { slug: string; answer: PlayAnswer }[];
  at: string;
  savedAt?: string;
};

function parseStuck(v: any): PlayStuck | null {
  if (!v || typeof v.title !== 'string' || !v.title.trim()) return null;
  return {
    id: typeof v.id === 'string' ? v.id : null,
    title: v.title,
    artist: typeof v.artist === 'string' ? v.artist : null,
    year: typeof v.year === 'number' ? v.year : null,
    spotify_url: typeof v.spotify_url === 'string' ? v.spotify_url : null,
  };
}

export function parsePlayResult(raw: string | null): PlayResult | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    if (!v || !Array.isArray(v.known) || typeof v.at !== 'string') return null;
    const known = v.known.filter((k: unknown): k is { slug: string; answer: PlayAnswer } =>
      !!k && typeof (k as { slug?: unknown }).slug === 'string' && ['love', 'know'].includes((k as { answer?: unknown }).answer as string));
    return {
      era: typeof v.era === 'number' ? v.era : null,
      sources: Array.isArray(v.sources) ? v.sources.filter((s: unknown) => typeof s === 'string') : [],
      wants: Array.isArray(v.wants) ? v.wants.filter((s: unknown) => typeof s === 'string') : [],
      open: typeof v.open === 'boolean' ? v.open : null,
      known,
      at: v.at,
      ...(parseStuck(v.stuck) ? { stuck: parseStuck(v.stuck)! } : {}),
      ...(typeof v.savedAt === 'string' ? { savedAt: v.savedAt } : {}),
    };
  } catch {
    return null;
  }
}

export function playRepertoireRows(result: PlayResult, songIds: Record<string, string>, userId: string, now: string) {
  const ids = [...new Set([...(result.stuck?.id ? [result.stuck.id] : []), ...result.known.map((k) => songIds[k.slug])].filter((id): id is string => !!id))];
  return ids.map((song_id) => ({ user_id: userId, song_id, confidence: PLAY_SAVE_CONFIDENCE, updated_at: now }));
}
