import { describe, expect, it } from 'vitest';
import { buildPlayDeck, parsePlayResult, pickPlayGrow, pickPlayRiddles, playRepertoireRows, playSlugs, summarisePlay, PLAY_RIDDLES } from './playGame';

const all = new Set(playSlugs());

describe('buildPlayDeck', () => {
  it('starts with the teen era, then two from the parents era, then two per picked place', () => {
    const deck = buildPlayDeck(1990, ['camp', 'sea'], all);
    expect(deck.slice(0, 4).every((c) => c.from === 'teen')).toBe(true);
    expect(deck.slice(4, 6).map((c) => c.from)).toEqual(['parents', 'parents']);
    expect(deck.filter((c) => c.from === 'camp')).toHaveLength(2);
    expect(deck.filter((c) => c.from === 'sea')).toHaveLength(2);
  });

  it('skips the parents era when there is no earlier one', () => {
    const deck = buildPlayDeck(1950, [], all);
    expect(deck.every((c) => c.from === 'teen')).toBe(true);
  });

  it('never repeats a song and caps the deck at 14', () => {
    const deck = buildPlayDeck(2010, ['growing', 'screen', 'radio', 'church', 'camp', 'shabbat', 'sea', 'march', 'sufi'], all);
    expect(deck.length).toBeLessThanOrEqual(14);
    expect(new Set(deck.map((c) => c.slug)).size).toBe(deck.length);
  });

  it('leaves out songs that are not in the library', () => {
    const available = new Set([...all].filter((s) => !s.startsWith('fast-car')));
    expect(buildPlayDeck(1980, [], available).some((c) => c.slug.startsWith('fast-car'))).toBe(false);
  });
});

describe('pickPlayRiddles', () => {
  it('prefers a riddle from each picked place', () => {
    expect(pickPlayRiddles(['sea'], all)[0].source).toBe('sea');
  });

  it('always returns three when it can', () => {
    expect(pickPlayRiddles([], all)).toHaveLength(3);
  });

  it('drops a riddle whose answers are missing', () => {
    const r = PLAY_RIDDLES[0];
    const available = new Set([...all].filter((s) => s !== r.others[0]));
    expect(pickPlayRiddles([r.source], available)).not.toContain(r);
  });
});

describe('pickPlayGrow', () => {
  it('puts folk songs first for curious players who did not ask to grow spiritually', () => {
    const grow = pickPlayGrow({ open: true, spirit: false, sources: ['radio'], deck: [], available: all });
    expect(grow.map((g) => g.slug)).toEqual([
      'shenandoah-traditional',
      'the-irish-rover-traditional-irish',
      'we-shall-overcome-charles-albert-tindley-frank-hamilton-guy-carawan',
    ]);
  });

  it('puts faith songs first for players who want to grow spiritually', () => {
    const grow = pickPlayGrow({ open: true, spirit: true, sources: ['radio'], deck: [], available: all });
    expect(grow.map((g) => g.label)).toEqual(['Spiritual', 'Nigun · a wordless Hasidic melody', 'Ilahi · a Turkish Sufi hymn']);
  });

  it('skips traditions the player already picked', () => {
    const grow = pickPlayGrow({ open: true, spirit: false, sources: ['camp', 'sea'], deck: [], available: all });
    expect(grow.some((g) => g.slug === 'shenandoah-traditional' || g.slug === 'the-irish-rover-traditional-irish')).toBe(false);
  });

  it('suggests more from their own places when they are not curious', () => {
    const deck = buildPlayDeck(1990, ['camp'], all);
    const grow = pickPlayGrow({ open: false, spirit: false, sources: ['camp'], deck, available: all });
    expect(grow).toHaveLength(3);
    expect(grow.some((g) => deck.some((d) => d.slug === g.slug))).toBe(false);
  });
});

describe('summarisePlay', () => {
  it('counts loved and known songs and ranks the places they came from', () => {
    const deck = buildPlayDeck(1990, ['camp'], all);
    const answers = Object.fromEntries(deck.map((c, i) => [c.slug, i === 0 ? 'love' : c.from === 'camp' ? 'know' : 'new'] as const));
    const s = summarisePlay(deck, answers);
    expect(s).toMatchObject({ love: 1, know: 2, total: 3 });
    expect(s.places[0]).toEqual(['camp', 2]);
  });
});

describe('parsePlayResult', () => {
  it('reads a stored result and keeps only loved and known songs', () => {
    const raw = JSON.stringify({ era: 1990, sources: ['camp'], wants: [], open: true, at: '2026-12-09T00:00:00Z', known: [{ slug: 'a', answer: 'love' }, { slug: 'b', answer: 'new' }, { slug: 3 }] });
    expect(parsePlayResult(raw)?.known).toEqual([{ slug: 'a', answer: 'love' }]);
  });

  it('returns null for missing or broken data', () => {
    expect(parsePlayResult(null)).toBeNull();
    expect(parsePlayResult('{oops')).toBeNull();
    expect(parsePlayResult(JSON.stringify({ known: [] }))).toBeNull();
  });
});

describe('playRepertoireRows', () => {
  it('saves every known song once, as Support, and skips songs it cannot find', () => {
    const result = { era: 1990, sources: [], wants: [], open: null, at: 'x', known: [{ slug: 'a', answer: 'love' as const }, { slug: 'b', answer: 'know' as const }, { slug: 'gone', answer: 'know' as const }] };
    const rows = playRepertoireRows(result, { a: 'id-a', b: 'id-b' }, 'u1', 'now');
    expect(rows).toEqual([
      { user_id: 'u1', song_id: 'id-a', confidence: 'support', updated_at: 'now' },
      { user_id: 'u1', song_id: 'id-b', confidence: 'support', updated_at: 'now' },
    ]);
  });
});

describe('the stuck song', () => {
  it('is read back from storage and saved first', () => {
    const raw = JSON.stringify({ era: null, sources: [], wants: [], open: null, at: 'x', known: [{ slug: 'a', answer: 'know' }], stuck: { id: 'id-s', title: 'Espresso', artist: 'Sabrina Carpenter', year: 2024, spotify_url: null } });
    const result = parsePlayResult(raw)!;
    expect(result.stuck?.title).toBe('Espresso');
    expect(playRepertoireRows(result, { a: 'id-a' }, 'u1', 'now').map((r) => r.song_id)).toEqual(['id-s', 'id-a']);
  });

  it('is left out when it has no title', () => {
    const raw = JSON.stringify({ at: 'x', known: [], stuck: { title: ' ' } });
    expect(parsePlayResult(raw)?.stuck).toBeUndefined();
  });
});
