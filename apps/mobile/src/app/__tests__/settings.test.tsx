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
const mockSetLocationApproximate = jest.fn();
const mockUpsertLocation = jest.fn();
const mockFetchNotificationSettings = jest.fn();
const mockSetNotificationSetting = jest.fn();
const mockFetchBlocked = jest.fn();

const mockChooseSharingUntil = jest.fn<() => Promise<string | null | undefined>>();
jest.mock('@/lib/sharing-duration', () => ({
  ...jest.requireActual<object>('@/lib/sharing-duration'),
  chooseSharingUntil: () => mockChooseSharingUntil(),
}));

jest.mock('@/features/map/api', () => ({
  fetchMyLocation: (...args: unknown[]) => mockFetchMyLocation(...args),
  setLocationSharing: (...args: unknown[]) => mockSetLocationSharing(...args),
  setLocationApproximate: (...args: unknown[]) => mockSetLocationApproximate(...args),
  upsertLocation: (...args: unknown[]) => mockUpsertLocation(...args),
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
const mockRequestBackgroundLocation = jest.fn();

jest.mock('@/lib/location-task', () => ({
  requestLocationPermissions: (...args: unknown[]) => mockRequestLocationPermissions(...args),
  startLocationSharing: (...args: unknown[]) => mockStartLocationSharing(...args),
  requestBackgroundLocation: (...args: unknown[]) => mockRequestBackgroundLocation(...args),
  stopLocationSharing: (...args: unknown[]) => mockStopLocationSharing(...args),
  stopLocationSharingQuietly: jest.fn(),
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
  mockChooseSharingUntil.mockResolvedValue(null);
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
      reason: 'Okej, du syns bara när appen är öppen.',
    } as never);

    const { client, screen } = await renderSettings();
    const { findByTestId, unmount } = screen;
    const row = await findByTestId('background-sharing');

    await act(async () => {
      fireEvent.press(row);
    });

    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe(
        'Okej, du syns bara när appen är öppen.',
      ),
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

describe('SettingsScreen precision', () => {
  it('is disabled while sharing is off', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);

    const { client, screen } = await renderSettings();
    const chip = await screen.findByRole('radio', { name: 'Exakt plats' });

    expect(chip.props.accessibilityState.disabled).toBe(true);
    expect(screen.queryByText('Hur länge du delar')).toBeNull();
    await screen.unmount();
    client.clear();
  });

  it('reflects the stored value and saves a change while sharing is enabled', async () => {
    mockFetchMyLocation.mockResolvedValue({
      user_id: 'user-1',
      lat: 59.3,
      lng: 18.1,
      sharing_enabled: true,
      approximate_enabled: false,
      updated_at: new Date().toISOString(),
    } as never);
    mockSetLocationApproximate.mockResolvedValue(undefined as never);

    const { client, screen } = await renderSettings();
    const approximate = await screen.findByRole('radio', { name: 'Ungefärlig plats' });
    await waitFor(() => expect(approximate.props.accessibilityState.disabled).toBe(false));
    expect(
      screen.getByRole('radio', { name: 'Exakt plats' }).props.accessibilityState.selected,
    ).toBe(true);

    await act(async () => {
      fireEvent.press(approximate);
    });

    await waitFor(() => expect(mockSetLocationApproximate).toHaveBeenCalledWith('user-1', true));
    expect(screen.getByText('Tills jag slutar dela')).toBeTruthy();
    await screen.unmount();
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

  it('says what the chosen precision means while sharing is on', async () => {
    mockFetchMyLocation.mockResolvedValue({
      user_id: 'user-1',
      lat: 59.3,
      lng: 18.1,
      sharing_enabled: true,
      updated_at: new Date().toISOString(),
    } as never);

    const { client, screen } = await renderSettings();
    const { findByText, unmount } = screen;
    await findByText('Polarna ser exakt var du är medan du delar.');
    await unmount();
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
