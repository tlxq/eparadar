import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render } from '@testing-library/react-native';

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: unknown }) => children,
  router: { replace: jest.fn(), canGoBack: () => false, back: jest.fn() },
  useFocusEffect: () => undefined,
}));
jest.mock('@/lib/confirm', () => ({ confirm: async () => true }));
jest.mock('@/lib/age-signal', () => ({ phoneSaysTooYoung: async () => false }));
jest.mock('@/features/auth/api', () => ({
  checkSignUpAge: async () => true,
  isSignUpDatabaseError: () => false,
  signUpWithProfile: jest.fn(),
}));

import SignUpScreen from '@/app/(auth)/sign-up';

describe('sign-up', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('asks the birth date before name, e-mail and password', async () => {
    const screen = await render(<SignUpScreen />);
    expect(screen.getByText('När är du född?')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Födelsedatum'), '2009-03-14');
    await fireEvent.press(screen.getByText('Nästa'));
    expect(await screen.findByText('Vad heter du?')).toBeTruthy();
  });

  it('does not keep a stale username error when submitting right after typing', async () => {
    const screen = await render(<SignUpScreen />);
    await fireEvent.changeText(screen.getByLabelText('Födelsedatum'), '2009-03-14');
    await fireEvent.press(screen.getByText('Nästa'));
    await fireEvent.changeText(await screen.findByLabelText('Visningsnamn'), 'Kim');
    await fireEvent.press(screen.getByText('Nästa'));
    const field = await screen.findByLabelText('Användarnamn');
    await fireEvent.changeText(field, 'ab');
    await fireEvent.press(screen.getByText('Nästa'));
    expect(screen.getByText('Minst 3 tecken.')).toBeTruthy();
    await act(async () => {
      field.props.onChangeText('kim_test');
      field.props.onSubmitEditing();
    });
    expect(screen.queryByText('Minst 3 tecken.')).toBeNull();
    expect(await screen.findByText('Din e-post')).toBeTruthy();
  });
});
