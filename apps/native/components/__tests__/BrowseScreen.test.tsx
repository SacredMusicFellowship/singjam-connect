import { fireEvent, render, screen } from '@testing-library/react-native';
import { BrowseScreen } from '@/app/browse/[kind]/[slug]';

const mockEntity = jest.fn();
const mockSongs = jest.fn();
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({ Stack: { Screen: () => null }, useRouter: () => ({ push: jest.fn(), replace: jest.fn() }), useLocalSearchParams: () => ({}) }));
jest.mock('@/lib/useMySongs', () => ({ useMySongs: () => ({ myConfidence: new Map(), addSong: jest.fn() }) }));
jest.mock('@/lib/useMySongTools', () => ({ useMySongTools: () => ({ tools: null, modals: null }) }));
jest.mock('@/lib/useFilterFacets', () => ({ useFilterFacets: () => ({ hierarchy: {}, expanded: {}, options: {}, facets: {}, yearBounds: null, activeCount: 0 }) }));
jest.mock('@/components/SongFilterSheet', () => ({ __esModule: true, default: () => null, emptyFilterDimensions: () => ({}) }));
jest.mock('@/components/SuggestionCard', () => () => null);
jest.mock('@/components/TextGroupCard', () => () => null);
jest.mock('@/components/AddSetting', () => () => null);
jest.mock('@/components/AddWords', () => () => null);
jest.mock('@/components/EditCatalogButton', () => () => null);
jest.mock('@/components/TextWords', () => () => null);
jest.mock('@singjam/core', () => ({
  ...jest.requireActual('@singjam/core'),
  loadBrowseEntity: () => mockEntity(),
  loadBrowseSongs: (...args: unknown[]) => mockSongs(...args),
  loadBrowseRelated: () => Promise.resolve([]),
}));

const genre = { kind: 'genre', slug: 'folk', name: 'Folk', subtitle: null, facts: [], notes: null, parents: [], children: [], related: [], songIds: [], roles: new Map() };

describe('a browse page', () => {
  it("offers another try when it fails to load, instead of saying it doesn't exist", async () => {
    mockEntity.mockRejectedValueOnce(new Error('timeout')).mockResolvedValue(genre);
    mockSongs.mockResolvedValue({ songs: [], members: 0 });
    await render(<BrowseScreen kind="genre" slug="folk" />);
    await fireEvent.press(await screen.findByText('Try again'));
    expect(await screen.findByText('Folk')).toBeTruthy();
    expect(mockSongs).toHaveBeenCalledWith({}, [], { countOptional: true });
  });

  it('says so when its songs fail to load, instead of showing none', async () => {
    mockEntity.mockResolvedValue(genre);
    mockSongs.mockRejectedValue(new Error('timeout'));
    await render(<BrowseScreen kind="genre" slug="folk" />);
    expect(await screen.findByText("Couldn't load this page.")).toBeTruthy();
  });

  it("says a page that isn't there doesn't exist", async () => {
    mockEntity.mockResolvedValue(null);
    await render(<BrowseScreen kind="genre" slug="nope" />);
    expect(await screen.findByText("This page doesn't exist.")).toBeTruthy();
  });
});
