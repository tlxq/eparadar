import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockCanGoBack = true;

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-router', () => ({
  router: {
    back: () => mockBack(),
    replace: (href: string) => mockReplace(href),
    canGoBack: () => mockCanGoBack,
  },
}));
jest.mock('@/features/auth/api', () => ({ deleteAccount: jest.fn() }));

import DeleteAccountScreen from '@/app/delete-account';
import { QueryWrapper } from '@/test-utils/query-client';

describe('DeleteAccountScreen', () => {
  it('lets the user keep the account and go back', async () => {
    const screen = await render(
      <QueryWrapper>
        <DeleteAccountScreen />
      </QueryWrapper>,
    );
    await fireEvent.press(screen.getByText('Behåll kontot'));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('puts the safe button above the destructive one', async () => {
    const screen = await render(
      <QueryWrapper>
        <DeleteAccountScreen />
      </QueryWrapper>,
    );
    const text = JSON.stringify(screen.toJSON());
    expect(text.indexOf('Behåll kontot')).toBeLessThan(text.indexOf('Radera kontot'));
  });

  it('goes home when there is nothing to go back to', async () => {
    mockCanGoBack = false;
    const screen = await render(
      <QueryWrapper>
        <DeleteAccountScreen />
      </QueryWrapper>,
    );
    await fireEvent.press(screen.getByText('Behåll kontot'));
    expect(mockReplace).toHaveBeenCalledWith('/');
    mockCanGoBack = true;
  });

  it('asks for the password on an empty submit', async () => {
    const screen = await render(
      <QueryWrapper>
        <DeleteAccountScreen />
      </QueryWrapper>,
    );
    await fireEvent.press(screen.getByText('Radera kontot'));
    expect(screen.getByText('Skriv ditt lösenord.')).toBeTruthy();
    expect(screen.getByLabelText('Visa lösenordet')).toBeTruthy();
  });
});
