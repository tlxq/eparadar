import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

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
    push: (href: unknown) => mockPush(href),
  },
}));
const mockPush = jest.fn();
const mockSignOut = jest.fn<() => Promise<void>>();
const mockConfirm = jest.fn<() => Promise<boolean>>();
const mockExport = jest.fn();
jest.mock('@/features/auth/api', () => ({
  deleteAccount: jest.fn(),
  signOut: () => mockSignOut(),
}));
jest.mock('@/lib/confirm', () => ({
  confirm: () => mockConfirm(),
  confirmDestructive: jest.fn(),
}));
jest.mock('@/store/auth', () => ({
  useAuthStore: (selector: (state: { session: { user: { email: string } } }) => unknown) =>
    selector({ session: { user: { email: 'anna@example.com' } } }),
}));
jest.mock('@/features/profile/export', () => ({
  useDataExport: () => ({ exporting: false, run: mockExport }),
}));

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

  it('signs out and opens the password reset with the address after a yes', async () => {
    mockConfirm.mockResolvedValue(true);
    mockSignOut.mockResolvedValue();
    const screen = await render(
      <QueryWrapper>
        <DeleteAccountScreen />
      </QueryWrapper>,
    );
    await fireEvent.press(screen.getByText('Glömt lösenord?'));
    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/(auth)/forgot-password',
        params: { email: 'anna@example.com' },
      }),
    );
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  it('stays signed in when the question is declined', async () => {
    mockConfirm.mockResolvedValue(false);
    mockSignOut.mockClear();
    const screen = await render(
      <QueryWrapper>
        <DeleteAccountScreen />
      </QueryWrapper>,
    );
    await fireEvent.press(screen.getByText('Glömt lösenord?'));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('runs the data download from the same export as Inställningar', async () => {
    const screen = await render(
      <QueryWrapper>
        <DeleteAccountScreen />
      </QueryWrapper>,
    );
    await fireEvent.press(screen.getByText('Ladda ner dina uppgifter först'));
    expect(mockExport).toHaveBeenCalledTimes(1);
  });
});
