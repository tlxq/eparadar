import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockBack = jest.fn();
const mockToast = jest.fn();
const mockChange = jest.fn<(email: string, current: string, next: string) => Promise<void>>();

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-router', () => ({
  router: { back: () => mockBack(), canGoBack: () => true, replace: jest.fn() },
}));
jest.mock('@/store/toast', () => ({
  ...jest.requireActual<typeof import('@/store/toast')>('@/store/toast'),
  showToast: (toast: unknown) => mockToast(toast),
}));
jest.mock('@/features/auth/api', () => ({
  ...jest.requireActual<typeof import('@/features/auth/api')>('@/features/auth/api'),
  changePassword: (email: string, current: string, next: string) =>
    mockChange(email, current, next),
}));

import ChangePasswordScreen from '@/app/change-password';
import { WrongPasswordError } from '@/features/auth/api';
import { useAuthStore } from '@/store/auth';

async function fill(current: string, next: string) {
  const screen = await render(<ChangePasswordScreen />);
  await fireEvent.changeText(screen.getByLabelText('Nuvarande lösenord'), current);
  await fireEvent.changeText(screen.getByLabelText('Nytt lösenord'), next);
  await fireEvent.press(screen.getByText('Spara lösenord'));
  return screen;
}

describe('ChangePasswordScreen', () => {
  beforeEach(() => {
    useAuthStore.setState({ session: { user: { email: 'kim@example.com' } } } as never);
    mockChange.mockReset().mockResolvedValue(undefined);
    mockBack.mockReset();
    mockToast.mockReset();
  });

  it('asks for the current password and a long enough new one', async () => {
    const screen = await fill('', 'kort');
    expect(screen.getByText('Skriv ditt nuvarande lösenord.')).toBeTruthy();
    expect(mockChange).not.toHaveBeenCalled();
  });

  it('saves the new password and goes back', async () => {
    await fill('gammalt12', 'hemligt123');
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(mockChange).toHaveBeenCalledWith('kim@example.com', 'gammalt12', 'hemligt123');
    expect(mockToast).toHaveBeenCalledWith({ tone: 'success', message: 'Nytt lösenord sparat.' });
  });

  it('shows a wrong current password on its field', async () => {
    mockChange.mockRejectedValue(new WrongPasswordError());
    const screen = await fill('fel', 'hemligt123');
    expect(await screen.findByText('Fel lösenord. Testa igen.')).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
  });
});
