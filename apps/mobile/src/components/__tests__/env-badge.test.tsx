import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';

const mockSignIn = jest.fn((_email: string, _password: string) => Promise.resolve());

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('@/features/auth/api', () => ({
  signIn: (email: string, password: string) => mockSignIn(email, password),
}));

jest.mock('@/lib/location-task', () => ({
  stopLocationSharingQuietly: () => Promise.resolve(),
}));

import { EnvBadge } from '@/components/env-badge';

describe('EnvBadge', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockSignIn.mockClear();
  });

  it('names the local database', async () => {
    const screen = await render(<EnvBadge env="local" />);
    expect(screen.getByText('Local')).toBeTruthy();
  });

  it('shows nothing in production', async () => {
    const screen = await render(<EnvBadge env="production" />);
    expect(screen.queryByText('Local')).toBeNull();
  });

  it('signs in as a seed user from a long press', async () => {
    const screen = await render(<EnvBadge env="local" dev />);
    await fireEvent(screen.getByText('Local'), 'longPress');
    await fireEvent.press(screen.getByText('Ella Ek'));
    await act(() => jest.runAllTimers());
    expect(mockSignIn).toHaveBeenCalledWith('ella@test.se', 'testtest');
  });

  it('offers no test users outside a dev build', async () => {
    const screen = await render(<EnvBadge env="local" dev={false} />);
    await fireEvent(screen.getByText('Local'), 'longPress');
    expect(screen.queryByText('Ella Ek')).toBeNull();
  });
});
