import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockVerify = jest.fn<(email: string, code: string) => Promise<void>>();

jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
  useLocalSearchParams: () => ({ email: 'kim@example.com' }),
}));
jest.mock('@/features/auth/api', () => ({
  CODE_LENGTH: 8,
  RESEND_COOLDOWN_S: 60,
  resendConfirmation: jest.fn(),
  verifySignUpCode: (email: string, code: string) => mockVerify(email, code),
}));

import CheckEmailScreen from '@/app/(auth)/check-email';

describe('check-email', () => {
  beforeEach(() => {
    mockVerify.mockReset();
  });

  it('keeps only digits and asks for all eight', async () => {
    const screen = await render(<CheckEmailScreen />);
    await fireEvent.changeText(screen.getByLabelText('Kod'), '12 a3');
    await fireEvent.press(screen.getByText('Bekräfta'));
    expect(screen.getByText('Skriv alla 8 siffrorna från mejlet.')).toBeTruthy();
    expect(mockVerify).not.toHaveBeenCalled();
  });

  it('confirms the e-mail with the code', async () => {
    mockVerify.mockResolvedValue(undefined);
    const screen = await render(<CheckEmailScreen />);
    await fireEvent.changeText(screen.getByLabelText('Kod'), '12345678');
    await fireEvent.press(screen.getByText('Bekräfta'));
    await waitFor(() => expect(mockVerify).toHaveBeenCalledWith('kim@example.com', '12345678'));
  });

  it('shows a wrong code next to the field', async () => {
    mockVerify.mockRejectedValue(
      new Error('Koden stämmer inte eller har gått ut. Be om en ny kod.'),
    );
    const screen = await render(<CheckEmailScreen />);
    await fireEvent.changeText(screen.getByLabelText('Kod'), '00000000');
    await fireEvent.press(screen.getByText('Bekräfta'));
    expect(await screen.findByText(/Koden stämmer inte/)).toBeTruthy();
  });

  it('offers a new code after the wait', async () => {
    const screen = await render(<CheckEmailScreen />);
    expect(screen.getByText(/Skicka igen om 60 s/)).toBeTruthy();
  });
});
