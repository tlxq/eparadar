import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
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
const mockSetLocationSharing = jest.fn();
const mockUpsertLocation = jest.fn();
const mockFetchNotificationSettings = jest.fn();
const mockSetNotificationSetting = jest.fn();
const mockFetchBlocked = jest.fn();

const mockSetHiddenUntil = jest.fn();

jest.mock('@/features/map/api', () => ({
  fetchMyLocation: (...args: unknown[]) => mockFetchMyLocation(...args),
  setLocationSharing: (...args: unknown[]) => mockSetLocationSharing(...args),
  upsertLocation: (...args: unknown[]) => mockUpsertLocation(...args),
  setHiddenUntil: (...args: unknown[]) => mockSetHiddenUntil(...args),
}));
jest.mock('@/features/profile/api', () => ({
  ...jest.requireActual<typeof import('@/features/profile/api')>('@/features/profile/api'),
  fetchNotificationSettings: (...args: unknown[]) => mockFetchNotificationSettings(...args),
  setNotificationSetting: (...args: unknown[]) => mockSetNotificationSetting(...args),
}));
jest.mock('@/features/friends/api', () => ({
  ...jest.requireActual<typeof import('@/features/friends/api')>('@/features/friends/api'),
  fetchBlocked: (...args: unknown[]) => mockFetchBlocked(...args),
}));
jest.mock('@/features/auth/api', () => ({
  ...jest.requireActual<typeof import('@/features/auth/api')>('@/features/auth/api'),
  signOut: jest.fn(),
}));

const mockRequestLocationPermissions = jest.fn();
const mockStartLocationSharing = jest.fn();
const mockStopLocationSharing = jest.fn();
const mockStopQuietly = jest.fn();
const mockRequestBackgroundLocation = jest.fn();

jest.mock('@/lib/location-task', () => ({
  requestLocationPermissions: (...args: unknown[]) => mockRequestLocationPermissions(...args),
  startLocationSharing: (...args: unknown[]) => mockStartLocationSharing(...args),
  requestBackgroundLocation: (...args: unknown[]) => mockRequestBackgroundLocation(...args),
  stopLocationSharing: (...args: unknown[]) => mockStopLocationSharing(...args),
  stopLocationSharingQuietly: (...args: unknown[]) => mockStopQuietly(...args),
}));

const mockIsAdmin = jest.fn(() => ({ data: false }));
jest.mock('@/features/moderation/admin', () => ({
  useIsAdmin: () => mockIsAdmin(),
}));

jest.mock('expo-location', () => ({
  getLastKnownPositionAsync: jest.fn(),
  getBackgroundPermissionsAsync: jest.fn(),
  getForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  Accuracy: { Balanced: 3 },
}));

function cardOf(node: { parent: unknown }) {
  let current = node.parent as { parent: unknown; props: { style?: unknown } } | null;
  while (current) {
    const style = StyleSheet.flatten(current.props.style as object | undefined) as
      { backgroundColor?: string } | undefined;
    if (style?.backgroundColor) return current;
    current = current.parent as typeof current;
  }
  return null;
}

import * as Location from 'expo-location';
import SettingsScreen from '@/app/settings';
import { useToastStore } from '@/store/toast';
import { createTestQueryClient } from '@/test-utils/query-client';

async function renderSettings() {
  const client = createTestQueryClient();
  const screen = await render(
    <QueryClientProvider client={client}>
      <SettingsScreen />
    </QueryClientProvider>,
  );
  return { client, screen };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(Location.getBackgroundPermissionsAsync).mockResolvedValue({
    status: 'granted',
  } as never);
  jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue({
    status: 'granted',
  } as never);
  jest.mocked(Location.getCurrentPositionAsync).mockRejectedValue(new Error('none') as never);
  useToastStore.setState({ toast: null });
  mockFetchNotificationSettings.mockResolvedValue({
    messages: true,
    friend_requests: true,
    meets: true,
    comments: true,
  } as never);
  mockFetchBlocked.mockResolvedValue([] as never);
  mockIsAdmin.mockReturnValue({ data: false });
});

describe('SettingsScreen admin entry', () => {
  it('puts Admin first for admins and opens the admin screen', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    mockIsAdmin.mockReturnValue({ data: true });
    const { client, screen } = await renderSettings();
    const entry = await screen.findByTestId('admin-entry');
    expect(screen.getByText('Nya medlemmar och rapporter')).toBeTruthy();
    const tree = JSON.stringify(screen.toJSON());
    expect(tree.indexOf('"admin-entry"')).toBeLessThan(tree.indexOf('"sharing-toggle"'));
    await act(async () => {
      fireEvent.press(entry);
    });
    expect(mockPush).toHaveBeenCalledWith('/admin');
    await screen.unmount();
    client.clear();
  });

  it('shows no admin entry to other people', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    const { client, screen } = await renderSettings();
    await screen.findByTestId('sharing-toggle');
    expect(screen.queryByTestId('admin-entry')).toBeNull();
    await screen.unmount();
    client.clear();
  });
});

describe('SettingsScreen privacy section', () => {
  it('opens the blocked list as its own screen and keeps the data download apart', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    const { client, screen } = await renderSettings();
    const blocked = await screen.findByTestId('blocked-link');
    await act(async () => {
      fireEvent.press(blocked);
    });
    expect(mockPush).toHaveBeenCalledWith('/blocked');
    expect(
      screen.queryByText('Du har inte blockerat någon. Blockera från någons profil.'),
    ).toBeNull();
    expect(cardOf(screen.getByText('Ladda ner mina uppgifter'))).toBe(cardOf(blocked));
    await screen.unmount();
    client.clear();
  });

  it('keeps Logga ut plain and Radera konto in a card of its own', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    const { client, screen } = await renderSettings();
    const logOut = await screen.findByText('Logga ut');
    const remove = screen.getByText('Radera konto');
    expect(cardOf(logOut)).not.toBe(cardOf(remove));
    await screen.unmount();
    client.clear();
  });
});

describe('SettingsScreen background sharing', () => {
  it('keeps the background row and shows the reason when background is declined', async () => {
    mockFetchMyLocation.mockResolvedValue({
      user_id: 'user-1',
      lat: 59.3,
      lng: 18.1,
      sharing_enabled: true,
      updated_at: new Date().toISOString(),
    } as never);
    jest.mocked(Location.getBackgroundPermissionsAsync).mockResolvedValue({
      status: 'undetermined',
    } as never);
    mockRequestBackgroundLocation.mockResolvedValue({
      granted: false,
      blocked: false,
      cancelled: true,
      reason: 'Du syns bara när appen är öppen.',
    } as never);

    const { client, screen } = await renderSettings();
    const { findByTestId, unmount } = screen;
    const row = await findByTestId('background-sharing');

    await act(async () => {
      fireEvent.press(row);
    });

    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe('Du syns bara när appen är öppen.'),
    );
    expect(mockStartLocationSharing).not.toHaveBeenCalled();
    expect(await findByTestId('background-sharing')).toBeTruthy();
    await unmount();
    client.clear();
  });

  it('starts the background task on focus when background was granted in system settings', async () => {
    mockFetchMyLocation.mockResolvedValue({
      user_id: 'user-1',
      lat: 59.3,
      lng: 18.1,
      sharing_enabled: true,
      updated_at: new Date().toISOString(),
    } as never);
    mockStartLocationSharing.mockResolvedValue(undefined as never);

    const { client, screen } = await renderSettings();
    const { unmount } = screen;

    await waitFor(() => expect(mockStartLocationSharing).toHaveBeenCalled());
    await unmount();
    client.clear();
  });

  it('offers background sharing later and starts it once granted', async () => {
    mockFetchMyLocation.mockResolvedValue({
      user_id: 'user-1',
      lat: 59.3,
      lng: 18.1,
      sharing_enabled: true,
      updated_at: new Date().toISOString(),
    } as never);
    jest.mocked(Location.getBackgroundPermissionsAsync).mockResolvedValue({
      status: 'undetermined',
    } as never);
    mockRequestBackgroundLocation.mockResolvedValue({ granted: true } as never);
    mockStartLocationSharing.mockResolvedValue(undefined as never);

    const { client, screen } = await renderSettings();
    const { findByTestId, queryByTestId, unmount } = screen;
    const row = await findByTestId('background-sharing');

    await act(async () => {
      fireEvent.press(row);
    });

    await waitFor(() => expect(mockStartLocationSharing).toHaveBeenCalledTimes(1));
    expect(mockRequestBackgroundLocation).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(queryByTestId('background-sharing')).toBeNull());
    await unmount();
    client.clear();
  });
});

describe('SettingsScreen notifications and blocked', () => {
  it('turns off one notification type', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    mockSetNotificationSetting.mockResolvedValue(undefined as never);

    const { client, screen } = await renderSettings();
    const { findByTestId, unmount } = screen;
    const toggle = await findByTestId('notify-meets');
    await waitFor(() => expect(toggle.props.value).toBe(true));

    await act(async () => {
      fireEvent(toggle, 'valueChange', false);
    });

    await waitFor(() =>
      expect(mockSetNotificationSetting).toHaveBeenCalledWith('user-1', 'meets', false),
    );
    await unmount();
    client.clear();
  });

  it('turns sharing off from the one sharing switch', async () => {
    mockFetchMyLocation.mockResolvedValue({
      user_id: 'user-1',
      lat: 59.3,
      lng: 18.1,
      sharing_enabled: true,
      updated_at: new Date().toISOString(),
    } as never);
    mockSetLocationSharing.mockResolvedValue(undefined as never);

    const { client, screen } = await renderSettings();
    const { findByTestId, unmount } = screen;
    const share = await findByTestId('sharing-toggle');
    await waitFor(() => expect(share.props.value).toBe(true));

    await act(async () => {
      fireEvent(share, 'valueChange', false);
    });

    await waitFor(() => expect(mockSetLocationSharing).toHaveBeenCalledWith('user-1', false));
    await unmount();
    client.clear();
  });

  it('stops the device task even when the flag write fails from the switch', async () => {
    mockFetchMyLocation.mockResolvedValue({
      user_id: 'user-1',
      lat: 59.3,
      lng: 18.1,
      sharing_enabled: true,
      updated_at: new Date().toISOString(),
    } as never);
    mockSetLocationSharing.mockRejectedValue(new Error('offline') as never);

    const { client, screen } = await renderSettings();
    const share = await screen.findByTestId('sharing-toggle');
    await waitFor(() => expect(share.props.value).toBe(true));
    mockStopQuietly.mockClear();
    await act(async () => {
      fireEvent(share, 'valueChange', false);
    });
    await waitFor(() => expect(mockSetLocationSharing).toHaveBeenCalledWith('user-1', false));
    await waitFor(() => expect(mockStopQuietly).toHaveBeenCalled());
    expect(mockStopLocationSharing).not.toHaveBeenCalled();
    await screen.unmount();
    client.clear();
  });

  it('keeps the screen working when turning sharing off fails after permission is gone', async () => {
    mockFetchMyLocation.mockResolvedValue({
      user_id: 'user-1',
      lat: 59.3,
      lng: 18.1,
      sharing_enabled: true,
      updated_at: new Date().toISOString(),
    } as never);
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue({
      status: 'denied',
    } as never);
    mockSetLocationSharing.mockRejectedValue(new Error('offline') as never);

    const unhandled: unknown[] = [];
    const listener = (reason: unknown) => unhandled.push(reason);
    process.on('unhandledRejection', listener);
    const { client, screen } = await renderSettings();
    expect(
      await screen.findByText(
        'Platsen är avstängd i telefonens inställningar, så delningen är av.',
      ),
    ).toBeTruthy();
    await act(async () => {
      await new Promise((resolve) => setImmediate(resolve));
    });
    process.off('unhandledRejection', listener);
    expect(mockSetLocationSharing).toHaveBeenCalledWith('user-1', false);
    expect(unhandled).toEqual([]);
    await screen.unmount();
    client.clear();
  });

  it('clears the location-off message when sharing is switched on again', async () => {
    mockFetchMyLocation.mockResolvedValue({
      user_id: 'user-1',
      lat: 59.3,
      lng: 18.1,
      sharing_enabled: true,
      updated_at: new Date().toISOString(),
    } as never);
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue({
      status: 'denied',
    } as never);
    mockSetLocationSharing.mockResolvedValue(undefined as never);
    mockRequestLocationPermissions.mockResolvedValue({
      granted: false,
      blocked: false,
      cancelled: true,
      reason: 'Avbrutet',
    } as never);

    const { client, screen } = await renderSettings();
    const message = 'Platsen är avstängd i telefonens inställningar, så delningen är av.';
    expect(await screen.findByText(message)).toBeTruthy();
    const share = await screen.findByTestId('sharing-toggle');
    await act(async () => {
      fireEvent(share, 'valueChange', true);
    });
    await waitFor(() => expect(screen.queryByText(message)).toBeNull());
    await screen.unmount();
    client.clear();
  });
});

describe('SettingsScreen hidden row', () => {
  it('shows Gömd till while hidden and shows you again from the row', async () => {
    const until = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
    mockFetchMyLocation.mockResolvedValue({
      user_id: 'user-1',
      lat: null,
      lng: null,
      sharing_enabled: true,
      hidden_until: until,
      updated_at: new Date().toISOString(),
    } as never);
    mockSetHiddenUntil.mockResolvedValue(undefined as never);

    const { client, screen } = await renderSettings();
    const row = await screen.findByTestId('hidden-until');
    expect(screen.getByText(/^Gömd till \d{2}:\d{2}$/)).toBeTruthy();
    await act(async () => {
      fireEvent.press(row);
    });
    await waitFor(() => expect(mockSetHiddenUntil).toHaveBeenCalledWith('user-1', null));
    await screen.unmount();
    client.clear();
  });

  it('has no hidden row while you are seen', async () => {
    mockFetchMyLocation.mockResolvedValue({
      user_id: 'user-1',
      lat: 59.3,
      lng: 18.1,
      sharing_enabled: true,
      hidden_until: null,
      updated_at: new Date().toISOString(),
    } as never);
    const { client, screen } = await renderSettings();
    await screen.findByTestId('sharing-toggle');
    expect(screen.queryByTestId('hidden-until')).toBeNull();
    await screen.unmount();
    client.clear();
  });
});

describe('SettingsScreen help section', () => {
  it('opens the problem report, has no shake switch and ends with the version', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    const { useProblemReportStore } = require('@/store/problem-report');
    const { client, screen } = await renderSettings();

    await act(async () => {
      fireEvent.press(await screen.findByText('Rapportera ett problem'));
    });
    expect(useProblemReportStore.getState().draft).toEqual({
      source: 'settings',
      screen: 'settings',
      screenshotUri: null,
    });
    expect(screen.queryByTestId('shake-toggle')).toBeNull();
    expect(screen.getByText(/^Version /)).toBeTruthy();

    useProblemReportStore.getState().close();
    await screen.unmount();
    client.clear();
  });
});
