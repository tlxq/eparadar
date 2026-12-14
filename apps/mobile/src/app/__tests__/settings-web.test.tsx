import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';

jest.mock('@/lib/platform', () => ({ ON_WEB: true }));
jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useFocusEffect: (effect: () => void) => {
    require('react').useEffect(() => {
      effect();
    }, [effect]);
  },
}));
jest.mock('@/store/auth', () => ({
  useAuthStore: (selector: (state: { session: { user: { id: string } } }) => unknown) =>
    selector({ session: { user: { id: 'user-1' } } }),
}));

const mockFetchMyLocation = jest.fn();
const mockUpsertLocation = jest.fn();
jest.mock('@/features/map/api', () => ({
  fetchMyLocation: (...args: unknown[]) => mockFetchMyLocation(...args),
  setLocationSharing: jest.fn(),
  upsertLocation: (...args: unknown[]) => mockUpsertLocation(...args),
}));
jest.mock('@/features/friends/api', () => ({
  ...jest.requireActual<typeof import('@/features/friends/api')>('@/features/friends/api'),
  fetchBlocked: () => Promise.resolve([]),
}));
jest.mock('@/lib/sharing-duration', () => ({
  ...jest.requireActual<object>('@/lib/sharing-duration'),
  chooseSharingUntil: () => Promise.resolve(null),
}));

const mockRequestLocationPermissions = jest.fn();
const mockStartLocationSharing = jest.fn();
jest.mock('@/lib/location-task', () => ({
  requestLocationPermissions: (...args: unknown[]) => mockRequestLocationPermissions(...args),
  startLocationSharing: (...args: unknown[]) => mockStartLocationSharing(...args),
  requestBackgroundLocation: jest.fn(),
  stopLocationSharing: jest.fn(),
  stopLocationSharingQuietly: jest.fn(),
}));
jest.mock('expo-location', () => ({
  getLastKnownPositionAsync: () => Promise.resolve(null),
  getBackgroundPermissionsAsync: jest.fn(),
  getForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: () =>
    Promise.resolve({ coords: { latitude: 59.3, longitude: 18.1 }, timestamp: Date.now() }),
  Accuracy: { Balanced: 3 },
}));

import SettingsScreen from '@/app/settings';
import { useToastStore } from '@/store/toast';
import { createTestQueryClient } from '@/test-utils/query-client';

describe('SettingsScreen on the web', () => {
  it('offers the sharing switch with the open-tab hint and no background row', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    mockRequestLocationPermissions.mockResolvedValue({ granted: true, background: false } as never);
    mockUpsertLocation.mockResolvedValue(undefined as never);
    const client = createTestQueryClient();
    const screen = await render(
      <QueryClientProvider client={client}>
        <SettingsScreen />
      </QueryClientProvider>,
    );

    const share = await screen.findByTestId('sharing-toggle');
    expect(screen.getByText(/Delar plats medan fliken är öppen/)).toBeTruthy();

    await act(async () => {
      fireEvent(share, 'valueChange', true);
    });

    await waitFor(() =>
      expect(mockUpsertLocation).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'user-1', sharingEnabled: true }),
      ),
    );
    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe(
        'Dina polare ser dig medan fliken är öppen.',
      ),
    );
    const { sharingUntil } = mockUpsertLocation.mock.calls[0][0] as { sharingUntil: string };
    const left = new Date(sharingUntil).getTime() - Date.now();
    expect(left).toBeGreaterThan(60 * 1000);
    expect(left).toBeLessThanOrEqual(2 * 60 * 1000);
    expect(screen.queryByTestId('sharing-duration')).toBeNull();
    expect(mockStartLocationSharing).not.toHaveBeenCalled();
    expect(screen.queryByTestId('background-sharing')).toBeNull();
    expect(screen.queryByText('Notiser')).toBeNull();
    await screen.unmount();
    client.clear();
  });
});
