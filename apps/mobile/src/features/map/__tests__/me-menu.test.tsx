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
import { MeMenu } from '@/features/map/components/me-menu';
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

async function renderMenu(location: DbRow<'locations'> | null) {
  const client = createTestQueryClient();
  const screen = await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={client}>
        <MeMenu
          visible
          anchor={{ x: 195, y: 400 }}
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

describe('MeMenu ghost mode', () => {
  it('turns ghost mode off by sharing the location', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    mockRequestLocationPermissions.mockResolvedValue({ granted: true, background: true } as never);

    const { client, screen } = await renderMenu(null);
    await fireEvent.press(screen.getByLabelText('Visa dig'));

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

    const { client, screen } = await renderMenu(null);
    await fireEvent.press(screen.getByLabelText('Visa dig'));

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

    const { client, screen } = await renderMenu(null);
    await fireEvent.press(screen.getByLabelText('Visa dig'));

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

    const { client, screen } = await renderMenu(null);
    await fireEvent.press(screen.getByLabelText('Visa dig'));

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
});

describe('MeMenu sharing settings', () => {
  it('shows the three rows while sharing', async () => {
    const { client, screen } = await renderMenu({ ...sharing, status_text: 'På väg' });
    expect(screen.getByTestId('me-menu')).toBeTruthy();
    expect(screen.getByText('Status')).toBeTruthy();
    expect(screen.getByText('På väg')).toBeTruthy();
    expect(screen.getByText('Vad ser polarna?')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Exakt' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Ungefär' })).toBeTruthy();
    expect(screen.getByText('Delar till')).toBeTruthy();
    expect(screen.getByText('Tills jag slutar dela')).toBeTruthy();
    await screen.unmount();
    client.clear();
  });

  it('says Ingen when there is no status and opens the status sheet on tap', async () => {
    const onStatus = jest.fn();
    const client = createTestQueryClient();
    const screen = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <QueryClientProvider client={client}>
          <MeMenu visible anchor={null} location={sharing} onClose={() => {}} onStatus={onStatus} />
        </QueryClientProvider>
      </SafeAreaProvider>,
    );
    expect(screen.getByText('Ingen')).toBeTruthy();
    await fireEvent.press(screen.getByText('Status'));
    expect(onStatus).toHaveBeenCalledTimes(1);
    await screen.unmount();
    client.clear();
  });

  it('saves the chosen precision', async () => {
    mockSetLocationApproximate.mockResolvedValue(undefined as never);
    const { client, screen } = await renderMenu({ ...sharing, approximate_enabled: true });
    await fireEvent.press(screen.getByRole('radio', { name: 'Exakt' }));
    await waitFor(() => expect(mockSetLocationApproximate).toHaveBeenCalledWith('user-1', false));
    await screen.unmount();
    client.clear();
  });

  it('only offers Visa dig while ghost', async () => {
    const { client, screen } = await renderMenu(null);
    expect(screen.queryByText('Status')).toBeNull();
    expect(screen.queryByRole('radio', { name: 'Exakt' })).toBeNull();
    expect(screen.queryByText('Delar till')).toBeNull();
    await screen.unmount();
    client.clear();
  });
});
