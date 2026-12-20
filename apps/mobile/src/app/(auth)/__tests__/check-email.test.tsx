import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockVerify = jest.fn<(email: string, code: string) => Promise<void>>();
const mockParams: { email: string; signUp?: string } = { email: 'kim@example.com' };

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: unknown }) => children,
  router: { replace: jest.fn() },
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/features/auth/api', () => ({
  ...jest.requireActual<typeof import('@/features/auth/api')>('@/features/auth/api'),
  RESEND_COOLDOWN_S: 60,
  resendConfirmation: jest.fn(),
  verifySignUpCode: (email: string, code: string) => mockVerify(email, code),
}));

import CheckEmailScreen from '@/app/(auth)/check-email';

describe('check-email', () => {
  beforeEach(() => {
    mockVerify.mockReset();
    delete mockParams.signUp;
  });

  it('tells a new sign-up that a known email gets a login mail instead', async () => {
    mockParams.signUp = '1';
    const screen = await render(<CheckEmailScreen />);
    expect(screen.getByText(/Har du redan ett konto\? Mejlet säger hur du loggar in/)).toBeTruthy();
    expect(screen.getByText('Fel e-post? Ändra')).toBeTruthy();
  });

  it('leaves that line out when coming from login', async () => {
    const screen = await render(<CheckEmailScreen />);
    expect(screen.queryByText(/Har du redan ett konto\?/)).toBeNull();
  });

  it('keeps only digits and asks for the whole code', async () => {
    const screen = await render(<CheckEmailScreen />);
    await fireEvent.changeText(screen.getByLabelText('Kod'), '12 a3');
    await fireEvent.press(screen.getByText('Bekräfta'));
    expect(screen.getByText('Skriv hela koden från mejlet.')).toBeTruthy();
    expect(mockVerify).not.toHaveBeenCalled();
  });

  it('confirms by itself once the last digit is typed or pasted', async () => {
    mockVerify.mockResolvedValue(undefined);
    const screen = await render(<CheckEmailScreen />);
    await fireEvent.changeText(screen.getByLabelText('Kod'), '1234567');
    expect(mockVerify).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText('Kod'), '123456789');
    await waitFor(() => expect(mockVerify).toHaveBeenCalledWith('kim@example.com', '12345678'));
    expect(mockVerify).toHaveBeenCalledTimes(1);
  });

  it('accepts a 6-digit code on Bekräfta and refuses 7 digits', async () => {
    mockVerify.mockResolvedValue(undefined);
    const screen = await render(<CheckEmailScreen />);
    await fireEvent.changeText(screen.getByLabelText('Kod'), '1234567');
    await fireEvent.press(screen.getByText('Bekräfta'));
    expect(screen.getByText('Skriv hela koden från mejlet.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Kod'), '123456');
    expect(mockVerify).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('Bekräfta'));
    await waitFor(() => expect(mockVerify).toHaveBeenCalledWith('kim@example.com', '123456'));
  });

  it('shows a wrong code next to the field', async () => {
    mockVerify.mockRejectedValue(
      new Error('Koden stämmer inte eller har gått ut. Be om en ny kod.'),
    );
    const screen = await render(<CheckEmailScreen />);
    await fireEvent.changeText(screen.getByLabelText('Kod'), '00000000');
    expect(await screen.findByText(/Koden stämmer inte/)).toBeTruthy();
  });

  it('offers a new code after the wait', async () => {
    const screen = await render(<CheckEmailScreen />);
    expect(screen.getByText(/Skicka igen om 60 s/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Skicka igen om/ })).toBeNull();
  });
});
