import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { AccessibilityInfo } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'dark',
}));

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

jest.mock('@/store/auth', () => ({
  useAuthStore: (selector: (state: { session: { user: { id: string } } }) => unknown) =>
    selector({ session: { user: { id: 'user-1' } } }),
}));

const mockSetLocationSharing = jest.fn();
const mockUpsertLocation = jest.fn();
const mockSetLocationApproximate = jest.fn();

jest.mock('@/lib/sharing-duration', () => ({
  ...jest.requireActual<object>('@/lib/sharing-duration'),
  chooseSharingUntil: () => Promise.resolve(null),
}));

jest.mock('@/features/map/api', () => ({
  ...jest.requireActual<object>('@/features/map/api'),
  setLocationSharing: (...args: unknown[]) => mockSetLocationSharing(...args),
  upsertLocation: (...args: unknown[]) => mockUpsertLocation(...args),
  setLocationApproximate: (...args: unknown[]) => mockSetLocationApproximate(...args),
}));

const mockRequestLocationPermissions = jest.fn();
const mockStartLocationSharing = jest.fn();
const mockStopLocationSharing = jest.fn();

jest.mock('@/lib/location-task', () => ({
  requestLocationPermissions: (...args: unknown[]) => mockRequestLocationPermissions(...args),
  startLocationSharing: (...args: unknown[]) => mockStartLocationSharing(...args),
  requestBackgroundLocation: jest.fn(),
  stopLocationSharing: (...args: unknown[]) => mockStopLocationSharing(...args),
  stopLocationSharingQuietly: jest.fn(),
}));

jest.mock('expo-location', () => ({
  getLastKnownPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  Accuracy: { Balanced: 3 },
}));

import * as Location from 'expo-location';
import { MeSheet } from '@/features/map/components/me-sheet';
import type { DbRow } from '@/lib/db-types';
import { useToastStore } from '@/store/toast';
import { createTestQueryClient } from '@/test-utils/query-client';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 34 },
};

const sharing = {
  user_id: 'user-1',
  lat: 59.3,
  lng: 18.1,
  sharing_enabled: true,
  updated_at: new Date().toISOString(),
} as DbRow<'locations'>;

async function renderSheet(location: DbRow<'locations'> | null) {
  const client = createTestQueryClient();
  const screen = await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={client}>
        <MeSheet
          visible
          profile={null}
          location={location}
          onClose={() => {}}
          onStatus={() => {}}
        />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
  return { client, screen };
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ toast: null });
  jest.mocked(Location.getCurrentPositionAsync).mockRejectedValue(new Error('none') as never);
  jest.mocked(Location.getLastKnownPositionAsync).mockResolvedValue({
    coords: { latitude: 59.3, longitude: 18.1 },
  } as never);
  mockUpsertLocation.mockResolvedValue(undefined as never);
  mockStartLocationSharing.mockResolvedValue(undefined as never);
});

describe('MeSheet ghost mode', () => {
  it('turns ghost mode off by sharing the location', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    mockRequestLocationPermissions.mockResolvedValue({ granted: true, background: true } as never);

    const { client, screen } = await renderSheet(null);
    await fireEvent.press(screen.getByLabelText('Slå av Gömd'));

    await waitFor(() => expect(mockUpsertLocation).toHaveBeenCalledTimes(1));
    expect(mockUpsertLocation).toHaveBeenCalledWith({
      userId: 'user-1',
      lat: 59.3,
      lng: 18.1,
      sharingEnabled: true,
      sharingUntil: null,
    });
    await waitFor(() => expect(mockStartLocationSharing).toHaveBeenCalledTimes(1));
    expect(announce).toHaveBeenCalledWith('Du syns för dina polare igen.');
    await screen.unmount();
    client.clear();
  });

  it('says so when sharing starts without background permission', async () => {
    mockRequestLocationPermissions.mockResolvedValue({ granted: true, background: false } as never);

    const { client, screen } = await renderSheet(null);
    await fireEvent.press(screen.getByLabelText('Slå av Gömd'));

    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe(
        'Dina polare ser dig när appen är öppen. Slå på ”Dela även när appen är stängd” i Inställningar.',
      ),
    );
    expect(mockStartLocationSharing).not.toHaveBeenCalled();
    await screen.unmount();
    client.clear();
  });

  it('shows the denial reason and never shares when permission is denied', async () => {
    mockRequestLocationPermissions.mockResolvedValue({
      granted: false,
      reason: 'Du behöver tillåta plats för att synas. Du är fortfarande gömd.',
      blocked: false,
      cancelled: false,
    } as never);

    const { client, screen } = await renderSheet(null);
    await fireEvent.press(screen.getByLabelText('Slå av Gömd'));

    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe(
        'Du behöver tillåta plats för att synas. Du är fortfarande gömd.',
      ),
    );
    expect(useToastStore.getState().toast?.action).toBeUndefined();
    expect(mockUpsertLocation).not.toHaveBeenCalled();
    expect(mockStartLocationSharing).not.toHaveBeenCalled();
    await screen.unmount();
    client.clear();
  });

  it('shows an error and does not share when no cached location exists', async () => {
    mockRequestLocationPermissions.mockResolvedValue({ granted: true, background: true } as never);
    jest.mocked(Location.getLastKnownPositionAsync).mockResolvedValue(null);

    const { client, screen } = await renderSheet(null);
    await fireEvent.press(screen.getByLabelText('Slå av Gömd'));

    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe(
        'Kunde inte hitta var du är. Öppna kartan och testa igen.',
      ),
    );
    expect(mockUpsertLocation).not.toHaveBeenCalled();
    expect(mockStartLocationSharing).not.toHaveBeenCalled();
    await screen.unmount();
    client.clear();
  });

  it('turns ghost mode on by stopping sharing and saving the off state', async () => {
    mockStopLocationSharing.mockResolvedValue(undefined as never);
    mockSetLocationSharing.mockResolvedValue(undefined as never);

    const { client, screen } = await renderSheet(sharing);
    await fireEvent.press(screen.getByLabelText('Slå på Gömd'));

    await waitFor(() => expect(mockSetLocationSharing).toHaveBeenCalledWith('user-1', false));
    expect(mockStopLocationSharing).toHaveBeenCalledTimes(1);
    expect(mockUpsertLocation).not.toHaveBeenCalled();
    await screen.unmount();
    client.clear();
  });
});

describe('MeSheet sharing settings', () => {
  it('shows precision and duration while sharing, without a way to Settings', async () => {
    const { client, screen } = await renderSheet(sharing);
    expect(screen.getByRole('radio', { name: 'Ungefärlig plats' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Exakt plats' })).toBeTruthy();
    expect(screen.getByText('Tills jag slutar dela')).toBeTruthy();
    expect(screen.getByText('Hur länge du delar')).toBeTruthy();
    expect(screen.queryByText('Ändra vad jag delar')).toBeNull();
    await screen.unmount();
    client.clear();
  });

  it('saves the chosen precision', async () => {
    mockSetLocationApproximate.mockResolvedValue(undefined as never);
    const { client, screen } = await renderSheet({ ...sharing, approximate_enabled: true });
    await fireEvent.press(screen.getByRole('radio', { name: 'Exakt plats' }));
    await waitFor(() => expect(mockSetLocationApproximate).toHaveBeenCalledWith('user-1', false));
    await screen.unmount();
    client.clear();
  });

  it('hides precision and duration while ghost', async () => {
    const { client, screen } = await renderSheet(null);
    expect(screen.queryByRole('radio', { name: 'Ungefärlig plats' })).toBeNull();
    expect(screen.queryByText('Hur länge du delar')).toBeNull();
    await screen.unmount();
    client.clear();
  });
});
