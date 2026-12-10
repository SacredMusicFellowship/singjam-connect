import { describe, expect, it } from 'vitest';
import { artistGenres, dealAnchored, inferPlayer, nextQuestion, whatChanged, type CatalogSong, type StuckPlay } from './stuckGame';

const song = (id: string, over: Partial<CatalogSong> = {}): CatalogSong => ({ id, title: id, artist: null, year: null, genres: [], themes: [], folk: false, ...over });

const catalog: CatalogSong[] = [
  song('same-artist', { artist: 'Band A', year: 1995, genres: ['Alternative Rock'] }),
  song('same-genre', { artist: 'Band B', year: 1994, genres: ['Alternative Rock'] }),
  song('far-pop', { artist: 'Singer C', year: 1960, genres: ['Pop'] }),
  song('sad-folk', { year: null, genres: ['Folk'], themes: ['Loss'], folk: true }),
  song('happy-folk', { year: null, genres: ['Folk'], themes: ['Joy'], folk: true }),
];
const noJitter = () => 0;

describe('artistGenres', () => {
  it("borrows genres from the artist's songs in the library", () => {
    expect(artistGenres(catalog, 'Band A feat. Someone')).toEqual(['Alternative Rock']);
    expect(artistGenres(catalog, null)).toEqual([]);
  });
});

describe('dealAnchored', () => {
  const anchor = { id: 'stuck', artist: 'Band A', year: 1996, genres: ['Alternative Rock'], feeling: 'cry' as const };

  it('deals the closest songs first and ends on a folk song with the same feeling', () => {
    const cards = dealAnchored(catalog, anchor, 4, noJitter);
    expect(cards.map((c) => c.id)).toEqual(['same-artist', 'same-genre', 'sad-folk']);
    expect(cards[0].reason).toBe('artist');
    expect(cards.at(-1)!.reason).toBe('folk');
  });

  it('skips songs already dealt and the stuck song itself', () => {
    const cards = dealAnchored([...catalog, song('stuck', { artist: 'Band A' })], { ...anchor, exclude: ['same-artist'] }, 4, noJitter);
    expect(cards.map((c) => c.id)).not.toContain('same-artist');
    expect(cards.map((c) => c.id)).not.toContain('stuck');
  });

  it('leaves out songs with nothing in common', () => {
    expect(dealAnchored(catalog, anchor, 8, noJitter).map((c) => c.id)).not.toContain('far-pop');
  });
});

const play = (over: Partial<StuckPlay> = {}): StuckPlay => ({
  at: '2026-12-09T12:00:00Z',
  song: { id: 's', title: 'Zombie', artist: 'The Cranberries', year: 1994, genres: ['Alternative Rock'] },
  cards: [],
  ...over,
});

describe('inferPlayer', () => {
  it('guesses a birth year from where they were when a song was everywhere', () => {
    const p = inferPlayer([play({ stage: 'high' })], 2026);
    expect(p.birth).toEqual({ from: 1976, to: 1980, clues: 1 });
  });

  it('narrows the guess as clues agree', () => {
    const p = inferPlayer([play({ stage: 'high' }), play({ song: { id: 't', title: 'Ironic', artist: 'Alanis Morissette', year: 1995, genres: [] }, stage: 'college' })], 2026);
    expect(p.birth).toEqual({ from: 1976, to: 1977, clues: 2 });
  });

  it('ranks genres by the stuck song and the cards they love', () => {
    const p = inferPlayer([play({ cards: [{ id: 'x', title: 'x', artist: null, year: 1970, genres: ['Folk'], reason: 'folk', answer: 'love' }, { id: 'y', title: 'y', artist: null, year: 1970, genres: ['Disco'], reason: 'years', answer: 'new' }] })], 2026);
    expect(p.genres.map((g) => g.name)).toEqual(['Alternative Rock', 'Folk']);
  });

  it('records how many dealt songs they knew in each play', () => {
    const cards = (['love', 'know', 'new', 'new'] as const).map((answer, i) => ({ id: `${i}`, title: '', artist: null, year: null, genres: [], reason: 'genre' as const, answer }));
    expect(inferPlayer([play({ cards })], 2026).hitRates).toEqual([0.5]);
  });
});

describe('nextQuestion', () => {
  it('asks about whatever it knows least', () => {
    const empty = inferPlayer([], 2026);
    expect(nextQuestion(empty, 1994)).toBe('stage');
    expect(nextQuestion(inferPlayer([play({ stage: 'high' })], 2026), 1994)).toBe('source');
    expect(nextQuestion(empty, null)).toBe('source');
  });
});

describe('whatChanged', () => {
  it('says what a play added', () => {
    const before = inferPlayer([play({ stage: 'high' })], 2026);
    const after = inferPlayer([play({ stage: 'high' }), play({ stage: 'college', source: 'radio', feeling: 'pumped', song: { id: 't', title: 'Ironic', artist: null, year: 1995, genres: ['Pop'] } })], 2026);
    expect(whatChanged(before, after)).toEqual([
      'Narrowed your age: born 1976–1980 → 1976–1977',
      'Pop is now one of your top kinds of music',
      'A new place your songs come from: the radio',
      'A new feeling in your songbook: pumps me up',
    ]);
  });
});
