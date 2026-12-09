import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, waitFor, within } from '@testing-library/react-native';
import { TextInput } from 'react-native';

let mockCanSwitch = true;
const mockSignIn = jest.fn((_email: string, _password: string): Promise<void> => Promise.resolve());

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

jest.mock('@/components/auth-shell', () => ({
  AuthShell: ({ children, footer }: { children: unknown; footer: unknown }) => {
    const { View } = require('react-native');
    return (
      <View>
        {children}
        <View testID="auth-footer">{footer}</View>
      </View>
    );
  },
}));

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: unknown }) => children,
  router: { push: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

jest.mock('@/lib/api', () => ({
  signIn: (email: string, password: string) => mockSignIn(email, password),
}));

jest.mock('@/features/auth/api', () => ({
  isUnconfirmedEmailError: jest.fn(),
  resendConfirmation: jest.fn(),
}));

jest.mock('@/features/dev/test-users', () => ({
  ...(jest.requireActual('@/features/dev/test-users') as object),
  canSwitchTestUser: () => mockCanSwitch,
}));

import LoginScreen from '@/app/(auth)/login';

describe('LoginScreen test users', () => {
  beforeEach(() => {
    mockSignIn.mockClear();
    mockCanSwitch = true;
  });

  it('starts with empty fields', async () => {
    const screen = await render(<LoginScreen />);
    expect(screen.getByLabelText('E-post').props.value).toBe('');
    expect(screen.getByLabelText('Lösenord').props.value).toBe('');
  });

  it('lists the test users when switching is allowed', async () => {
    const screen = await render(<LoginScreen />);
    expect(screen.getByText('Logga in som testanvändare')).toBeTruthy();
    expect(screen.getByText('Alva Sund')).toBeTruthy();
  });

  it('keeps the test users out of the pinned footer', async () => {
    const screen = await render(<LoginScreen />);
    const footer = within(screen.getByTestId('auth-footer'));
    expect(footer.getByText('Logga in')).toBeTruthy();
    expect(footer.queryByText('Alva Sund')).toBeNull();
  });

  it('hides the test users otherwise', async () => {
    mockCanSwitch = false;
    const screen = await render(<LoginScreen />);
    expect(screen.queryByText('Logga in som testanvändare')).toBeNull();
    expect(screen.queryByText('Alva Sund')).toBeNull();
  });

  it('signs in as the tapped test user', async () => {
    const screen = await render(<LoginScreen />);
    await fireEvent.press(screen.getByText('Ella Ek'));
    await waitFor(() => expect(mockSignIn).toHaveBeenCalledWith('ella@test.se', 'testtest'));
  });

  it('shows the error when a test user cannot sign in', async () => {
    mockSignIn.mockImplementationOnce(() =>
      Promise.reject(
        new Error('Kunde inte logga in. E-post eller lösenord stämmer inte. Testa igen.'),
      ),
    );
    const screen = await render(<LoginScreen />);
    await fireEvent.press(screen.getByText('Ella Ek'));
    expect(
      await screen.findByText(
        'Kunde inte logga in. E-post eller lösenord stämmer inte. Testa igen.',
      ),
    ).toBeTruthy();
  });

  it('ignores a second tap while signing in', async () => {
    let finish = () => {};
    mockSignIn.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const screen = await render(<LoginScreen />);
    const ella = screen.getByText('Ella Ek');
    const alva = screen.getByText('Alva Sund');
    await act(async () => {
      const first = fireEvent.press(ella);
      const second = fireEvent.press(alva);
      finish();
      await Promise.all([first, second]);
    });
    expect(mockSignIn).toHaveBeenCalledTimes(1);
    expect(mockSignIn).toHaveBeenCalledWith('ella@test.se', 'testtest');
  });
});

describe('LoginScreen keyboard', () => {
  it('Enter in the email field focuses the password field', async () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus').mockImplementation(() => {});
    const screen = await render(<LoginScreen />);
    await fireEvent(screen.getByLabelText('E-post'), 'submitEditing', {
      nativeEvent: { text: '' },
    });
    expect(focus).toHaveBeenCalledTimes(1);
    const focused = focus.mock.contexts[0] as { props: { accessibilityLabel?: string } };
    expect(focused.props.accessibilityLabel).toBe('Lösenord');
    focus.mockRestore();
  });
});
