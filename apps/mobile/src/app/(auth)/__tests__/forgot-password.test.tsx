import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockSend = jest.fn<(email: string) => Promise<void>>();
const mockReset = jest.fn<(email: string, code: string, password: string) => Promise<boolean>>();
const mockToast = jest.fn();

jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
  useLocalSearchParams: () => ({ email: 'kim@example.com' }),
}));
jest.mock('@/store/toast', () => ({
  ...jest.requireActual<typeof import('@/store/toast')>('@/store/toast'),
  showToast: (toast: unknown) => mockToast(toast),
}));
jest.mock('@/features/auth/api', () => ({
  ...jest.requireActual<typeof import('@/features/auth/api')>('@/features/auth/api'),
  RESEND_COOLDOWN_S: 60,
  sendPasswordReset: (email: string) => mockSend(email),
  resetPasswordWithCode: (email: string, code: string, password: string) =>
    mockReset(email, code, password),
}));

import ForgotPasswordScreen from '@/app/(auth)/forgot-password';

async function openCodeStep() {
  const screen = await render(<ForgotPasswordScreen />);
  await fireEvent.press(screen.getByText('Skicka kod'));
  await screen.findByLabelText('Kod');
  return screen;
}

describe('forgot-password', () => {
  beforeEach(() => {
    mockSend.mockReset().mockResolvedValue(undefined);
    mockReset.mockReset();
    mockToast.mockReset();
  });

  it('sends a code to the e-mail', async () => {
    await openCodeStep();
    expect(mockSend).toHaveBeenCalledWith('kim@example.com');
  });

  it('asks for the whole code and a long enough password', async () => {
    const screen = await openCodeStep();
    await fireEvent.changeText(screen.getByLabelText('Kod'), '123');
    await fireEvent.changeText(screen.getByLabelText('Nytt lösenord'), 'kort');
    await fireEvent.press(screen.getByText('Spara lösenord'));
    expect(screen.getByText('Skriv hela koden från mejlet.')).toBeTruthy();
    expect(mockReset).not.toHaveBeenCalled();
  });

  it('saves the new password with the code', async () => {
    mockReset.mockResolvedValue(true);
    const screen = await openCodeStep();
    await fireEvent.changeText(screen.getByLabelText('Kod'), '12345678');
    await fireEvent.changeText(screen.getByLabelText('Nytt lösenord'), 'hemligt123');
    await fireEvent.press(screen.getByText('Spara lösenord'));
    await waitFor(() =>
      expect(mockReset).toHaveBeenCalledWith('kim@example.com', '12345678', 'hemligt123'),
    );
    expect(mockToast).toHaveBeenCalledWith({
      tone: 'success',
      message: 'Nytt lösenord sparat. Du är inloggad.',
    });
  });

  it('says so when the code worked but the password was not saved', async () => {
    mockReset.mockResolvedValue(false);
    const screen = await openCodeStep();
    await fireEvent.changeText(screen.getByLabelText('Kod'), '12345678');
    await fireEvent.changeText(screen.getByLabelText('Nytt lösenord'), 'hemligt123');
    await fireEvent.press(screen.getByText('Spara lösenord'));
    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ tone: 'error' })),
    );
  });

  it('shows a wrong code next to the field', async () => {
    mockReset.mockRejectedValue(
      new Error('Koden stämmer inte eller har gått ut. Be om en ny kod.'),
    );
    const screen = await openCodeStep();
    await fireEvent.changeText(screen.getByLabelText('Kod'), '00000000');
    await fireEvent.changeText(screen.getByLabelText('Nytt lösenord'), 'hemligt123');
    await fireEvent.press(screen.getByText('Spara lösenord'));
    expect(await screen.findByText(/Koden stämmer inte/)).toBeTruthy();
  });
});
