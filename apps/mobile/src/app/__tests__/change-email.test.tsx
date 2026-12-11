import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockBack = jest.fn();
const mockToast = jest.fn();
const mockSend = jest.fn<(email: string, password: string, newEmail: string) => Promise<void>>();
const mockVerify = jest.fn<(newEmail: string, code: string) => Promise<void>>();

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
  RESEND_COOLDOWN_S: 60,
  sendEmailChange: (email: string, password: string, newEmail: string) =>
    mockSend(email, password, newEmail),
  verifyEmailChange: (newEmail: string, code: string) => mockVerify(newEmail, code),
  resendEmailChange: jest.fn(),
}));

import ChangeEmailScreen from '@/app/change-email';
import { useAuthStore } from '@/store/auth';

async function fill(newEmail: string, password: string) {
  const screen = await render(<ChangeEmailScreen />);
  await fireEvent.changeText(screen.getByLabelText('Ny e-post'), newEmail);
  await fireEvent.changeText(screen.getByLabelText('Nuvarande lösenord'), password);
  await fireEvent.press(screen.getByText('Skicka kod'));
  return screen;
}

describe('ChangeEmailScreen', () => {
  beforeEach(() => {
    useAuthStore.setState({ session: { user: { email: 'kim@example.com' } } } as never);
    mockSend.mockReset().mockResolvedValue(undefined);
    mockVerify.mockReset().mockResolvedValue(undefined);
    mockBack.mockReset();
    mockToast.mockReset();
  });

  it('says when the new e-mail is the one in use', async () => {
    const screen = await fill('Kim@example.com', 'hemligt123');
    expect(screen.getByText('Det är redan din e-post.')).toBeTruthy();
    expect(mockSend).not.toHaveBeenCalled();
  });

  it('sends a code to the new e-mail and changes it with the code', async () => {
    const screen = await fill(' ny@example.com ', 'hemligt123');
    expect(mockSend).toHaveBeenCalledWith('kim@example.com', 'hemligt123', 'ny@example.com');
    await fireEvent.changeText(await screen.findByLabelText('Kod'), '12345678');
    await fireEvent.press(screen.getAllByText('Byt e-post').at(-1)!);
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(mockVerify).toHaveBeenCalledWith('ny@example.com', '12345678');
    expect(mockToast).toHaveBeenCalledWith({
      tone: 'success',
      message: 'E-posten är bytt. Logga in med den nästa gång.',
    });
  });
});
