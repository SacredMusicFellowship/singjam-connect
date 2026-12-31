import { fireEvent, render, screen } from '@testing-library/react-native';
import BrowseIndexScreen from '@/app/browse/[kind]/index';

const mockIndex = jest.fn();
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({ Stack: { Screen: () => null }, useRouter: () => ({ push: jest.fn() }), useLocalSearchParams: () => ({ kind: 'people' }) }));
jest.mock('@/components/EditCatalogButton', () => () => null);
jest.mock('@singjam/core', () => ({ ...jest.requireActual('@singjam/core'), loadBrowseIndex: () => mockIndex() }));

it('offers another try when the list fails to load, instead of saying there are no matches', async () => {
  mockIndex.mockRejectedValueOnce(new Error('timeout')).mockResolvedValue([{ href: '/people/ada', label: 'Ada Whitcombe', count: 2 }]);
  await render(<BrowseIndexScreen />);
  expect(await screen.findByText("Couldn't load this page.")).toBeTruthy();
  expect(screen.queryByText('No matches.')).toBeNull();
  await fireEvent.press(screen.getByText('Try again'));
  expect(await screen.findByText('Ada Whitcombe')).toBeTruthy();
});
