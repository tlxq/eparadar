import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

const mockMutate = jest.fn();
let mockSuggestMe: { data: boolean | undefined; isPending: boolean } = {
  data: undefined,
  isPending: true,
};

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('@/features/friends/hooks', () => ({
  useSuggestMe: () => mockSuggestMe,
  useSetSuggestMe: () => ({ mutate: mockMutate }),
}));

import { SuggestMeRow } from '@/features/friends/components/suggest-me-row';

describe('SuggestMeRow', () => {
  beforeEach(() => {
    mockMutate.mockReset();
    mockSuggestMe = { data: undefined, isPending: false };
  });

  it('is on when nothing is saved, and says who sees you', async () => {
    const screen = await render(<SuggestMeRow />);
    expect(screen.getByText('Föreslå mig för andra')).toBeTruthy();
    expect(
      screen.getByText('Dina polares polare kan se dig under Folk du kanske känner.'),
    ).toBeTruthy();
    expect(screen.getByTestId('suggest-me').props.value).toBe(true);
  });

  it('saves off when turned off', async () => {
    mockSuggestMe = { data: true, isPending: false };
    const screen = await render(<SuggestMeRow />);
    await fireEvent(screen.getByTestId('suggest-me'), 'valueChange', false);
    expect(mockMutate).toHaveBeenCalledWith(false);
  });
});
