import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';

jest.mock('expo-router', () => {
  const { Text } = require('react-native');
  return { Redirect: ({ href }: { href: string }) => <Text>{`redirect:${href}`}</Text> };
});

jest.mock('@/lib/web-return', () => ({ signedInHome: () => '/karta' }));

let mockSession: object | null = null;
jest.mock('@/store/auth', () => ({
  useAuthStore: (select: (state: { session: object | null }) => unknown) =>
    select({ session: mockSession }),
}));

import Index from '@/app/index';

describe('root index', () => {
  it('opens Karta when signed in', async () => {
    mockSession = { user: { id: 'u1' } };
    const screen = await render(<Index />);
    expect(screen.getByText('redirect:/karta')).toBeTruthy();
  });

  it('opens the start screen when signed out', async () => {
    mockSession = null;
    const screen = await render(<Index />);
    expect(screen.getByText('redirect:/start')).toBeTruthy();
  });
});
