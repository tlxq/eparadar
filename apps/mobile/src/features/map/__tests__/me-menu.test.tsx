import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';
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
const mockSetHiddenUntil = jest.fn();

jest.mock('@/features/map/api', () => ({
  ...jest.requireActual<object>('@/features/map/api'),
  setLocationSharing: (...args: unknown[]) => mockSetLocationSharing(...args),
  upsertLocation: (...args: unknown[]) => mockUpsertLocation(...args),
  setHiddenUntil: (...args: unknown[]) => mockSetHiddenUntil(...args),
}));

const mockFetchFriends = jest.fn();
jest.mock('@/features/friends/api', () => ({
  ...jest.requireActual<object>('@/features/friends/api'),
  fetchFriends: (...args: unknown[]) => mockFetchFriends(...args),
}));

const mockRequestLocationPermissions = jest.fn();

jest.mock('@/lib/location-permission', () => ({
  requestLocationPermissions: (...args: unknown[]) => mockRequestLocationPermissions(...args),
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

async function renderMenu(location: DbRow<'locations'> | null | undefined) {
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
  mockSetHiddenUntil.mockResolvedValue(undefined as never);
  mockFetchFriends.mockResolvedValue([] as never);
});

describe('MeMenu while the location is not known', () => {
  it('offers to hide but never to show, and claims nothing about who sees you', async () => {
    const { client, screen } = await renderMenu(undefined);
    expect(screen.getByLabelText('Göm dig')).toBeTruthy();
    expect(screen.queryByLabelText('Visa dig')).toBeNull();
    expect(screen.queryByText('Gömd · ingen ser var du är')).toBeNull();
    expect(screen.queryByText(/polare ser dig här/)).toBeNull();
    expect(screen.getByTestId('me-menu-who-sees')).toHaveTextContent(/Vi vet inte än/);
    await screen.unmount();
    client.clear();
  });
});

describe('MeMenu ghost mode', () => {
  it('turns ghost mode off by sharing the location', async () => {
    mockRequestLocationPermissions.mockResolvedValue({ granted: true } as never);

    const { client, screen } = await renderMenu(null);
    await fireEvent.press(screen.getByLabelText('Visa dig'));

    await waitFor(() => expect(mockUpsertLocation).toHaveBeenCalledTimes(1));
    expect(mockUpsertLocation).toHaveBeenCalledWith({
      userId: 'user-1',
      lat: 59.3,
      lng: 18.1,
      sharingEnabled: true,
      hiddenUntil: null,
    });
    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe(
        'Dina polare ser dig. Din plats uppdateras medan appen är öppen.',
      ),
    );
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
    await screen.unmount();
    client.clear();
  });

  it('shows an error and does not share when no cached location exists', async () => {
    mockRequestLocationPermissions.mockResolvedValue({ granted: true } as never);
    jest.mocked(Location.getLastKnownPositionAsync).mockResolvedValue(null);

    const { client, screen } = await renderMenu(null);
    await fireEvent.press(screen.getByLabelText('Visa dig'));

    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe(
        'Kunde inte hitta var du är. Öppna kartan och testa igen.',
      ),
    );
    expect(mockUpsertLocation).not.toHaveBeenCalled();
    await screen.unmount();
    client.clear();
  });
});

describe('MeMenu sharing settings', () => {
  it('shows the two rows while sharing', async () => {
    const { client, screen } = await renderMenu({ ...sharing, status_text: 'På väg' });
    expect(screen.getByTestId('me-menu')).toBeTruthy();
    expect(screen.getByText('Status')).toBeTruthy();
    expect(screen.getByText('På väg')).toBeTruthy();
    expect(screen.getByText('Göm dig')).toBeTruthy();
    await screen.unmount();
    client.clear();
  });

  it('says Sätt status when there is no status and opens the status sheet on tap', async () => {
    const onStatus = jest.fn();
    const client = createTestQueryClient();
    const screen = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <QueryClientProvider client={client}>
          <MeMenu visible anchor={null} location={sharing} onClose={() => {}} onStatus={onStatus} />
        </QueryClientProvider>
      </SafeAreaProvider>,
    );
    expect(screen.queryByText('Status')).toBeNull();
    await fireEvent.press(screen.getByText('Sätt status'));
    expect(onStatus).toHaveBeenCalledTimes(1);
    await screen.unmount();
    client.clear();
  });

  it('only offers Visa dig while ghost', async () => {
    const { client, screen } = await renderMenu(null);
    expect(screen.queryByText('Status')).toBeNull();
    expect(screen.queryByText('Sätt status')).toBeNull();
    expect(screen.queryByText('Göm dig')).toBeNull();
    await screen.unmount();
    client.clear();
  });

  it('shows when a timed hide ends and shows you again on tap', async () => {
    const until = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
    const { client, screen } = await renderMenu({ ...sharing, hidden_until: until });
    expect(screen.getByText(/^Gömd till \d{2}:\d{2}$/)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Visa dig'));
    await waitFor(() => expect(mockSetHiddenUntil).toHaveBeenCalledWith('user-1', null));
    expect(mockUpsertLocation).not.toHaveBeenCalled();
    await waitFor(() => expect(useToastStore.getState().toast?.message).toBe('Du syns igen.'));
    await screen.unmount();
    client.clear();
  });
});

describe('MeMenu who sees you', () => {
  it('says how many polare see you and when it updates', async () => {
    mockFetchFriends.mockResolvedValue([{}, {}, {}, {}] as never);
    const { client, screen } = await renderMenu(sharing);
    expect(
      await screen.findByText('4 polare ser dig här · uppdateras när appen är öppen'),
    ).toBeTruthy();
    await screen.unmount();
    client.clear();
  });

  it('says only polare can see you when you have none yet', async () => {
    const { client, screen } = await renderMenu(sharing);
    expect(await screen.findByText('Bara polare kan se dig, och du har inga än')).toBeTruthy();
    await screen.unmount();
    client.clear();
  });

  it('says nobody sees you while hidden until shown', async () => {
    const { client, screen } = await renderMenu({ ...sharing, sharing_enabled: false });
    expect(screen.getByText('Gömd · ingen ser var du är')).toBeTruthy();
    await screen.unmount();
    client.clear();
  });
});
