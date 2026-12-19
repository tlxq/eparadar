import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';

jest.mock('@/lib/platform', () => ({ ON_WEB: true }));
jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
}));
jest.mock('@/store/auth', () => ({
  useAuthStore: (selector: (state: { session: { user: { id: string } } }) => unknown) =>
    selector({ session: { user: { id: 'user-1' } } }),
}));

const mockFetchMyLocation = jest.fn();
jest.mock('@/features/map/api', () => ({
  fetchMyLocation: (...args: unknown[]) => mockFetchMyLocation(...args),
  setLocationSharing: jest.fn(),
  upsertLocation: jest.fn(),
}));
jest.mock('@/features/friends/api', () => ({
  ...jest.requireActual<typeof import('@/features/friends/api')>('@/features/friends/api'),
  fetchBlocked: () => Promise.resolve([]),
}));

jest.mock('expo-location', () => ({
  getLastKnownPositionAsync: () => Promise.resolve(null),
  getForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: () =>
    Promise.resolve({ coords: { latitude: 59.3, longitude: 18.1 }, timestamp: Date.now() }),
  Accuracy: { Balanced: 3 },
}));

import SettingsScreen from '@/app/settings';
import { createTestQueryClient } from '@/test-utils/query-client';

describe('SettingsScreen on the web', () => {
  it('links to the me menu and has no background row or notifications', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    const client = createTestQueryClient();
    const screen = await render(
      <QueryClientProvider client={client}>
        <SettingsScreen />
      </QueryClientProvider>,
    );

    await screen.findByTestId('visibility-link');
    expect(screen.getByText('Gömd')).toBeTruthy();
    expect(screen.queryByTestId('background-sharing')).toBeNull();
    expect(screen.queryByText('Notiser')).toBeNull();
    await screen.unmount();
    client.clear();
  });
});
