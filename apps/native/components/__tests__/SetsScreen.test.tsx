import { useEffect } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import SetsScreen from '@/app/(tabs)/sets';

let mockFocus: () => void = () => {};
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useFocusEffect: (effect: () => void) => {
    mockFocus = effect;
    const { useEffect: useMockEffect } = jest.requireActual('react') as { useEffect: typeof useEffect };
    useMockEffect(effect, [effect]);
  },
}));
jest.mock('@/lib/supabase', () => ({
  supabase: { auth: { getSession: () => Promise.resolve({ data: { session: null } }) } },
}));
jest.mock('@/lib/cache', () => ({ readCache: () => Promise.resolve(null), writeCache: jest.fn() }));
jest.mock('@/components/BrandHeader', () => () => null);

// Small pages, since the list draws only its first ten rows in a test.
const PAGE = 3;
// A date's + must arrive encoded, or the API reads it as a space and refuses the cursor.
const cursor = (n: number) => `2026-05-01T10:00:00.${String(n).padStart(6, '0')}+00:00_${n}`;
const setsFrom = (newest: number, count: number) =>
  Array.from({ length: Math.min(count, newest) }, (_, i) => ({
    id: String(newest - i), name: `Harbor set ${newest - i}`, description: null, ownerUserId: null, ownerName: null, ownerUsername: null,
  }));

// Answers /api/sets with `api.newest` made-up public sets, newest first.
const api = { newest: 0, before: async (_kind: string): Promise<'fail' | void> => {} };
const urls: string[] = [];
beforeEach(() => {
  urls.length = 0;
  api.before = async () => {};
  global.fetch = jest.fn(async (url: string) => {
    urls.push(url);
    const params = new URL(url).searchParams;
    const kind = params.get('public') ?? 'first';
    const after = params.get('after');
    const start = after ? Number(after.split('_')[1]) - 1 : api.newest;
    const rows = setsFrom(start, kind === 'all' ? start : PAGE);
    if ((await api.before(kind)) === 'fail') return { ok: false, status: 500, json: () => Promise.reject(new Error('no body')) };
    const last = Number(rows.at(-1)?.id);
    return {
      ok: true, status: 200,
      json: async () => ({
        owned: [], collaborating: [], authenticated: false, public: rows,
        publicHasMore: last > 1, publicNextCursor: kind === 'all' ? null : cursor(last),
      }),
    };
  }) as unknown as typeof fetch;
});

const names = () => screen.queryAllByText(/^Harbor set \d+$/).map((n) => Number(String(n.props.children).split(' ')[2]));
const range = (from: number, to: number) => Array.from({ length: from - to + 1 }, (_, i) => from - i);
const showSets = async (newest: number) => {
  api.newest = newest;
  await render(<SetsScreen />);
};

describe('Sets screen', () => {
  it('continues from the last set loaded', async () => {
    await showSets(6);
    await fireEvent.press(await screen.findByText('Load more'));
    await waitFor(() => expect(names()).toEqual(range(6, 1)));
    expect(urls.at(-1)).toContain(`/api/sets?public=more&after=${encodeURIComponent(cursor(4))}`);
    expect(screen.queryByText('Load more')).toBeNull();
  });

  it('drops a page that no longer follows on after a refresh', async () => {
    await showSets(9);
    await screen.findByText('Load more');
    let release = () => {};
    const held = new Promise<void>((resolve) => { release = resolve; });
    api.before = async (kind) => { if (kind === 'more') await held; };
    // Awaiting the press would wait for the held page too.
    const pressed = fireEvent.press(screen.getByText('Load more'));
    await screen.findByText('Loading…');
    api.newest = 11;
    await act(async () => { mockFocus(); });
    await screen.findByText('Harbor set 11');
    await act(async () => { release(); await pressed; });
    expect(names()).toEqual(range(11, 9));
    await fireEvent.press(await screen.findByText('Load more'));
    await waitFor(() => expect(names()).toEqual(range(11, 6)));
  });

  it('searches every set even when typed while a page loads', async () => {
    await showSets(9);
    await screen.findByText('Load more');
    let release = () => {};
    const held = new Promise<void>((resolve) => { release = resolve; });
    api.before = async (kind) => { if (kind === 'more') await held; };
    // Awaiting the press would wait for the held page too.
    const pressed = fireEvent.press(screen.getByText('Load more'));
    await screen.findByText('Loading…');
    await fireEvent.changeText(screen.getByLabelText('Search sets'), 'Harbor set 1');
    await act(async () => { release(); await pressed; });
    await waitFor(() => expect(names()).toEqual([1]));
  });

  it('says when more sets could not load, and tries again', async () => {
    await showSets(6);
    await screen.findByText('Load more');
    api.before = async () => 'fail';
    await fireEvent.press(screen.getByText('Load more'));
    expect(await screen.findByText("Couldn't load more sets.")).toBeTruthy();
    api.before = async () => {};
    await fireEvent.press(screen.getByText('Try again'));
    await waitFor(() => expect(names()).toEqual(range(6, 1)));
    expect(screen.queryByText("Couldn't load more sets.")).toBeNull();
  });

  it('says when the page could not load, and tries again', async () => {
    api.before = async () => 'fail';
    await showSets(3);
    expect(await screen.findByText("Couldn't load this page.")).toBeTruthy();
    api.before = async () => {};
    await fireEvent.press(screen.getByText('Try again'));
    await waitFor(() => expect(names()).toEqual(range(3, 1)));
  });
});
