import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockReserve = jest.fn<(code: string) => Promise<{ email: string; password: string }>>();
const mockSignIn = jest.fn<(email: string, password: string) => Promise<void>>();
const mockForget = jest.fn();

jest.mock('expo-router', () => ({ Redirect: () => null }));
jest.mock('@/features/auth/demo-code', () => ({ DEMO_CODE: 'klass' }));
jest.mock('@/lib/sign-in', () => ({
  signIn: (email: string, password: string) => mockSignIn(email, password),
}));

jest.mock('@/features/auth/api', () => ({
  reserveDemoAccount: (code: string) => mockReserve(code),
  forgetDemoLogin: () => mockForget(),
}));

import DemoScreen from '@/app/(auth)/demo';

const LOGIN = { email: 'demo-grodan1234@demo.eparadar.se', password: 'hemligt-och-langt' };

describe('demo', () => {
  beforeEach(() => {
    mockReserve.mockReset().mockResolvedValue(LOGIN);
    mockSignIn.mockReset().mockResolvedValue(undefined);
    mockForget.mockReset();
  });

  it('fills in a reserved account that cannot be edited', async () => {
    const screen = await render(<DemoScreen />);
    const email = await screen.findByDisplayValue(LOGIN.email);
    expect(mockReserve).toHaveBeenCalledWith('klass');
    expect(email.props.editable).toBe(false);
    expect(screen.getByLabelText('Lösenord').props.editable).toBe(false);
  });

  it('logs in to the reserved account', async () => {
    const screen = await render(<DemoScreen />);
    await screen.findByDisplayValue(LOGIN.email);
    await fireEvent.press(screen.getByText('Logga in'));
    expect(mockSignIn).toHaveBeenCalledWith(LOGIN.email, LOGIN.password);
  });

  it('says when every test account is taken and tries again on press', async () => {
    mockReserve.mockRejectedValueOnce(new Error('Alla testkonton är tagna.'));
    const screen = await render(<DemoScreen />);
    expect(await screen.findByText('Alla testkonton är tagna.')).toBeTruthy();
    expect(screen.queryByText(/redan ifyllt/)).toBeNull();
    await fireEvent.press(screen.getByText('Logga in'));
    await waitFor(() => expect(mockReserve).toHaveBeenCalledTimes(2));
    expect(await screen.findByDisplayValue(LOGIN.email)).toBeTruthy();
  });

  it('forgets a login that no longer works', async () => {
    mockSignIn.mockRejectedValueOnce(new Error('Fel e-post eller lösenord.'));
    const screen = await render(<DemoScreen />);
    await screen.findByDisplayValue(LOGIN.email);
    await fireEvent.press(screen.getByText('Logga in'));
    expect(await screen.findByText('Fel e-post eller lösenord.')).toBeTruthy();
    expect(mockForget).toHaveBeenCalled();
  });
});
