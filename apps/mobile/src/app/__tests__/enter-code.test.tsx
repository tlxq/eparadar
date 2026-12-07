import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import type { ReactNode } from 'react';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ code: 'k7p-2q' }),
}));

jest.mock('@/components/form-screen', () => ({
  FormScreen: ({ children }: { children: ReactNode }) => children,
}));

import EnterFriendCodeScreen from '@/app/friends/enter-code';

describe('EnterFriendCodeScreen', () => {
  it('starts with the code that was typed before it failed', async () => {
    const screen = await render(<EnterFriendCodeScreen />);
    expect(screen.getByLabelText('Kompiskod, sex tecken').props.value).toBe('K7P2Q');
  });
});
