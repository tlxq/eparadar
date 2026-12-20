import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

const mockOpenProfile = jest.fn();
const mockHide = jest.fn();
let mockSuggested: { data: unknown } = { data: undefined };

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('@/store/person-sheet', () => ({
  openProfile: (id: string) => mockOpenProfile(id),
}));
jest.mock('@/components/avatar', () => ({ Avatar: () => null }));
jest.mock('@/features/friends/hooks', () => ({
  useSuggestedPolare: () => mockSuggested,
  useHideSuggestion: () => mockHide,
}));

import { SuggestedPolare } from '@/features/friends/components/suggested-polare';

const elsa = { id: 'elsa', username: 'elsa', display_name: 'Elsa Strand', avatar_url: null };

describe('SuggestedPolare', () => {
  beforeEach(() => {
    mockOpenProfile.mockReset();
    mockHide.mockReset();
    mockSuggested = { data: [{ ...elsa, mutual_count: 2 }] };
  });

  it('shows the name, the username and how many polare you share', async () => {
    const screen = await render(<SuggestedPolare />);
    expect(screen.getByText('Folk du kanske känner')).toBeTruthy();
    expect(screen.getByText('Elsa Strand')).toBeTruthy();
    expect(screen.getByText('@elsa · 2 gemensamma polare')).toBeTruthy();
  });

  it('says "gemensam polare" for one', async () => {
    mockSuggested = { data: [{ ...elsa, mutual_count: 1 }] };
    const screen = await render(<SuggestedPolare />);
    expect(screen.getByText('@elsa · 1 gemensam polare')).toBeTruthy();
  });

  it('opens the person on a tap', async () => {
    const screen = await render(<SuggestedPolare />);
    await fireEvent.press(screen.getByLabelText('Elsa Strand, 2 gemensamma polare. Visa profil'));
    expect(mockOpenProfile).toHaveBeenCalledWith('elsa');
  });

  it('hides a suggestion with the ✕, without opening the person', async () => {
    const screen = await render(<SuggestedPolare />);
    await fireEvent.press(screen.getByLabelText('Dölj Elsa Strand'));
    expect(mockHide).toHaveBeenCalledWith(expect.objectContaining({ id: 'elsa' }));
    expect(mockOpenProfile).not.toHaveBeenCalled();
  });

  it('is hidden when there is nobody to suggest, or while loading', async () => {
    mockSuggested = { data: [] };
    const empty = await render(<SuggestedPolare />);
    expect(empty.queryByText('Folk du kanske känner')).toBeNull();
    empty.unmount();
    mockSuggested = { data: undefined };
    const loading = await render(<SuggestedPolare />);
    expect(loading.queryByText('Folk du kanske känner')).toBeNull();
  });
});
