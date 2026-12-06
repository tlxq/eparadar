import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

import { EnvBadge } from '@/components/env-badge';

describe('EnvBadge', () => {
  it('names the local database', async () => {
    const screen = await render(<EnvBadge env="local" />);
    expect(screen.getByText('Lokal')).toBeTruthy();
  });

  it('names staging', async () => {
    const screen = await render(<EnvBadge env="staging" />);
    expect(screen.getByText('Staging')).toBeTruthy();
  });

  it('shows nothing in production', async () => {
    const screen = await render(<EnvBadge env="production" />);
    expect(screen.queryByText('Lokal')).toBeNull();
    expect(screen.queryByText('Staging')).toBeNull();
  });
});
