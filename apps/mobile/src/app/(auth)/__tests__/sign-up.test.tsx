import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

const mockReplace = jest.fn();
const mockSignUp = jest.fn(async (..._args: unknown[]) => undefined);

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: unknown }) => children,
  router: {
    replace: (...args: unknown[]) => mockReplace(...args),
    canGoBack: () => false,
    back: jest.fn(),
  },
  useFocusEffect: () => undefined,
  useLocalSearchParams: () => ({}),
}));
jest.mock('@/lib/age-signal', () => ({ phoneSaysTooYoung: async () => false }));
jest.mock('@/features/auth/api', () => ({
  AgeCheckError: class AgeCheckError extends Error {},
  checkSignUpAge: async () => true,
  signUpWithBirthDate: (...args: unknown[]) => mockSignUp(...args),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';

import SignUpScreen from '@/app/(auth)/sign-up';

describe('sign-up', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  async function pickBirthDate(screen: Awaited<ReturnType<typeof render>>, year: string) {
    await fireEvent.press(screen.getByLabelText('Månad mars'));
    await fireEvent.press(screen.getByLabelText('Dag 14'));
    await fireEvent.press(screen.getByLabelText(`År ${year}`));
  }

  it('asks the birth date before the account', async () => {
    const screen = await render(<SignUpScreen />);
    expect(screen.getByText('Födelsedatum')).toBeTruthy();
    await pickBirthDate(screen, '2009');
    await fireEvent.press(screen.getByText('Nästa'));
    expect(await screen.findByText('Skapa ditt konto')).toBeTruthy();
    expect(screen.getByLabelText('E-post')).toBeTruthy();
  });

  it('does not keep a stale password error when submitting right after typing', async () => {
    const screen = await render(<SignUpScreen />);
    await pickBirthDate(screen, '2009');
    await fireEvent.press(screen.getByText('Nästa'));
    await fireEvent.changeText(await screen.findByLabelText('E-post'), 'kim@example.com');
    const field = screen.getByLabelText('Lösenord');
    await fireEvent.changeText(field, 'kort');
    await fireEvent.press(screen.getByText('Skapa konto'));
    expect(screen.getByText(/Du har 4/)).toBeTruthy();
    await act(async () => {
      field.props.onChangeText('ett-langt-losenord-1');
      field.props.onSubmitEditing();
    });
    expect(screen.queryByText(/Du har 4/)).toBeNull();
    await waitFor(() => expect(mockSignUp).toHaveBeenCalled());
  });

  it('shows the age under the wheels once a date is picked', async () => {
    const screen = await render(<SignUpScreen />);
    expect(screen.getByText('Välj ditt födelsedatum')).toBeTruthy();
    expect(screen.queryByText(/^\d+ år$/)).toBeNull();
    await pickBirthDate(screen, '2009');
    expect(screen.getByText(/^\d+ år$/)).toBeTruthy();
    expect(screen.queryByText('Välj ditt födelsedatum')).toBeNull();
  });

  it('asks for a date before going on', async () => {
    const screen = await render(<SignUpScreen />);
    await fireEvent.press(screen.getByText('Nästa'));
    expect(await screen.findByText('Välj ditt födelsedatum.')).toBeTruthy();
  });

  it('explains and goes to the age page when under the age limit, without a lock', async () => {
    const screen = await render(<SignUpScreen />);
    const year = String(new Date().getFullYear() - 10);
    await pickBirthDate(screen, year);
    await fireEvent.press(screen.getByText('Nästa'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/age-refused'));
  });

  it('refuses a year the wheels show right at the start, the way the flow picks it', async () => {
    const screen = await render(<SignUpScreen />);
    const year = new Date().getFullYear() - 1;
    await fireEvent.press(screen.getByLabelText(`År ${year}`));
    await fireEvent.press(screen.getByText('Nästa'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/age-refused'));
    expect(screen.queryByText('Skapa ditt konto')).toBeNull();
  });

  it('refuses a 14-year-old picked with the month and day wheels too', async () => {
    const now = new Date();
    const screen = await render(<SignUpScreen />);
    await pickBirthDate(screen, String(now.getFullYear() - 14));
    await fireEvent.press(screen.getByText('Nästa'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/age-refused'));
    expect(screen.queryByText('Skapa ditt konto')).toBeNull();
  });

  it('shows the refusal again on the next start and never offers the wheels', async () => {
    const first = await render(<SignUpScreen />);
    await pickBirthDate(first, String(new Date().getFullYear() - 10));
    await fireEvent.press(first.getByText('Nästa'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/age-refused'));
    first.unmount();
    mockReplace.mockClear();

    const second = await render(<SignUpScreen />);
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/age-refused'));
    expect(second.queryByLabelText('Dag 14')).toBeNull();
  });

  it('does not refuse a phone that was never refused', async () => {
    await render(<SignUpScreen />);
    await act(async () => {});
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
