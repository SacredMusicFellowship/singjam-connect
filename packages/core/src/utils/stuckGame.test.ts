import { describe, expect, it } from 'vitest';
import { artistGenres, dealAnchored, inferPlayer, isTimeless, probeDecades, whatChanged, type CatalogSong, type StuckCard, type StuckPlay } from './stuckGame';

const song = (id: string, over: Partial<CatalogSong> = {}): CatalogSong => ({
  id, title: id, artist: null, year: null, timeless: false, genres: [], themes: [], forms: [], cultures: [], occasions: [], communities: [], ...over,
});
const noJitter = () => 0;

describe('isTimeless', () => {
  it('treats shanties, hymns and rounds as timeless, whatever their recordings', () => {
    expect(isTimeless({ genres: ['Folk'], forms: ['Sea song'], recordingYear: 2021, writtenYear: 1850 })).toBe(true);
    expect(isTimeless({ genres: ['Sacred'], forms: ['Hymn'], recordingYear: 1972, writtenYear: 1772 })).toBe(true);
  });
  it('treats a recording made long after the song was written as timeless', () => {
    expect(isTimeless({ genres: ['Folk'], forms: [], recordingYear: 1965, writtenYear: 1880 })).toBe(true);
  });
  it('keeps a folk song with its own hit record in its years', () => {
    expect(isTimeless({ genres: ['Folk'], forms: [], recordingYear: 1988, writtenYear: 1988 })).toBe(false);
  });
  it('treats a song with no recording year as timeless', () => {
    expect(isTimeless({ genres: ['Pop'], forms: [], recordingYear: null, writtenYear: null })).toBe(true);
  });
});

describe('artistGenres', () => {
  it("borrows genres from the artist's songs in the library", () => {
    expect(artistGenres([song('a', { artist: 'Band A', genres: ['Grunge'] })], 'Band A feat. Someone')).toEqual(['Grunge']);
    expect(artistGenres([], null)).toEqual([]);
  });
});

describe('dealAnchored', () => {
  const pop: CatalogSong[] = [
    song('same-artist', { artist: 'Band A', year: 1995, genres: ['Alternative Rock'] }),
    song('same-genre', { artist: 'Band B', year: 1994, genres: ['Alternative Rock'] }),
    song('far-pop', { artist: 'Singer C', year: 1960, genres: ['Pop'] }),
    song('sixties-rock', { artist: 'Band D', year: 1965, genres: ['Alternative Rock'] }),
    song('hymn', { timeless: true, genres: ['Sacred'], forms: ['Hymn'] }),
    song('shanty', { timeless: true, genres: ['Folk'], forms: ['Sea song'], occasions: ['Pub sing'] }),
    song('other-shanty', { timeless: true, genres: ['Folk'], forms: ['Shanty', 'Sea song'] }),
  ];
  const nineties = { id: 'stuck', artist: 'Band A', year: 1996, timeless: false, genres: ['Alternative Rock'] };

  it('deals the closest songs first, then a song from a decade to probe, then a folk song', () => {
    const cards = dealAnchored(pop, { ...nineties, probe: [1960] }, 5, noJitter);
    expect(cards.map((c) => [c.id, c.reason])).toEqual([
      ['same-artist', 'artist'], ['same-genre', 'genre'], ['sixties-rock', 'decade'], [expect.stringMatching(/shanty/), 'folk'],
    ]);
  });

  it('keeps timeless songs out of the main cards for a song with a popular moment', () => {
    expect(dealAnchored(pop, nineties, 8, noJitter).slice(0, -1).map((c) => c.id)).not.toContain('hymn');
  });

  it('deals a timeless song by form and occasion, never by year', () => {
    const cards = dealAnchored(pop, { id: 'wellerman', artist: 'Nathan Evans', year: null, timeless: true, genres: ['Folk'], forms: ['Sea song'], occasions: ['Pub sing'] }, 8, noJitter);
    expect(cards.map((c) => c.id)).toEqual(['shanty', 'other-shanty']);
    expect(cards[0]).toMatchObject({ reason: 'form', because: 'Sea song' });
  });

  it('skips songs already dealt and the stuck song itself', () => {
    const cards = dealAnchored([...pop, song('stuck', { artist: 'Band A' })], { ...nineties, exclude: ['same-artist'] }, 4, noJitter);
    expect(cards.map((c) => c.id)).not.toContain('same-artist');
    expect(cards.map((c) => c.id)).not.toContain('stuck');
  });

  it('boosts camp songs when they say they know it from camp', () => {
    const camp = [song('camp-song', { timeless: true, occasions: ['Summer camp'], genres: ["Children's Music"] }), song('other', { timeless: true })];
    const cards = dealAnchored(camp, { id: 'x', artist: null, year: null, timeless: true, genres: [], source: 'camp' }, 4, noJitter);
    expect(cards.map((c) => c.id)).toEqual(['camp-song']);
  });
});

const card = (year: number | null, answer: StuckCard['answer'], genres: string[] = []): StuckCard => ({ id: `${year}-${answer}-${genres}`, title: '', artist: null, year, genres, reason: 'genre', answer });
const play = (over: Partial<StuckPlay> = {}): StuckPlay => ({
  at: '2026-12-09T12:00:00Z',
  song: { id: 's', title: 'Zombie', artist: 'The Cranberries', year: 1994, timeless: false, genres: ['Alternative Rock'] },
  cards: [],
  ...over,
});

describe('probeDecades', () => {
  it('picks the decades with the fewest answers, skipping the stuck song’s own', () => {
    const plays = [play({ cards: [card(1955, 'know'), card(1965, 'know'), card(1975, 'new')] })];
    expect(probeDecades(plays, 2026, 1984)).toEqual([1990, 2000]);
  });
});

describe('inferPlayer', () => {
  it('reads age from how they know a song with a popular moment', () => {
    expect(inferPlayer([play({ source: 'high' })], 2026).birth).toEqual({ from: 1976, to: 1980, clues: 1 });
  });

  it('learns nothing about age from a timeless song', () => {
    const wellerman = play({ source: 'high', song: { id: 'w', title: 'Wellerman', artist: null, year: null, timeless: true, genres: ['Folk'] } });
    expect(inferPlayer([wellerman], 2026).birth).toBeNull();
  });

  it('narrows the guess with the dealt songs they love', () => {
    const p = inferPlayer([play({ source: 'high', cards: [card(1997, 'love'), card(1999, 'love')] })], 2026);
    expect(p.birth).toEqual({ from: 1976, to: 1980, clues: 3 });
  });

  it('makes no guess while the clues are too spread out', () => {
    expect(inferPlayer([play({ cards: [card(1995, 'know')] })], 2026).birth).toBeNull();
  });

  it('ranks genres by the stuck song and the cards they love', () => {
    const p = inferPlayer([play({ cards: [card(1970, 'love', ['Folk']), card(1970, 'new', ['Disco'])] })], 2026);
    expect(p.genres.map((g) => g.name)).toEqual(['Alternative Rock', 'Folk']);
  });

  it('records how many dealt songs they knew in each play', () => {
    const cards = (['love', 'know', 'new', 'new'] as const).map((a) => card(null, a));
    expect(inferPlayer([play({ cards })], 2026).hitRates).toEqual([0.5]);
  });
});

describe('whatChanged', () => {
  it('says what a play added', () => {
    const before = inferPlayer([play({ source: 'high' })], 2026);
    const after = inferPlayer([play({ source: 'high' }), play({ source: 'radio', feeling: 'pumped', cards: [card(1996, 'love', ['Pop']), card(1998, 'love', ['Pop'])] })], 2026);
    expect(whatChanged(before, after)).toEqual([
      'Pop is now one of your top kinds of music',
      'A new place your songs come from: the radio',
      'A new feeling in your songbook: pumps me up',
    ]);
  });
});
