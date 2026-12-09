import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

jest.mock('expo-router', () => ({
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
  } as never);
  mockFetchBlocked.mockResolvedValue([] as never);
});

describe('SettingsScreen privacy section', () => {
  it('puts the data download in its own card, apart from the blocked list', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    const { client, screen } = await renderSettings();
    const blocked = await screen.findByText('Du har inte blockerat någon.');
    const download = screen.getByText('Ladda ner mina uppgifter');
    const downloadCard = cardOf(download);
    expect(downloadCard).not.toBeNull();
    expect(downloadCard).not.toBe(cardOf(blocked));
    await screen.unmount();
    client.clear();
  });
});

describe('SettingsScreen sharing toggle', () => {
  it('requests permission and upserts a shared location when enabled', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    mockRequestLocationPermissions.mockResolvedValue({ granted: true, background: true } as never);
    jest.mocked(Location.getLastKnownPositionAsync).mockResolvedValue({
      coords: { latitude: 59.3, longitude: 18.1 },
    } as never);
    mockUpsertLocation.mockResolvedValue(undefined as never);
    mockStartLocationSharing.mockResolvedValue(undefined as never);

    const { client, screen } = await renderSettings();
    const { findByTestId, unmount } = screen;
    const toggle = await findByTestId('sharing-toggle');
    expect(toggle.props.value).toBe(false);

    await act(async () => {
      fireEvent(toggle, 'valueChange', true);
    });

    await waitFor(() => expect(mockUpsertLocation).toHaveBeenCalledTimes(1));
    expect(mockRequestLocationPermissions).toHaveBeenCalledTimes(1);
    expect(mockUpsertLocation).toHaveBeenCalledWith({
      userId: 'user-1',
      lat: 59.3,
      lng: 18.1,
      sharingEnabled: true,
      sharingUntil: null,
    });
    expect(mockStartLocationSharing).toHaveBeenCalledTimes(1);
    expect(useToastStore.getState().toast?.message).toBe('Nu ser dina kompisar dig på kartan!');
    await unmount();
    client.clear();
  });

  it('moves the switch at once and says what it is doing while sharing starts', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    let grant: (value: unknown) => void = () => {};
    mockRequestLocationPermissions.mockReturnValue(new Promise((resolve) => (grant = resolve)));
    jest.mocked(Location.getLastKnownPositionAsync).mockResolvedValue({
      coords: { latitude: 59.3, longitude: 18.1 },
    } as never);
    mockUpsertLocation.mockResolvedValue(undefined as never);
    mockStartLocationSharing.mockResolvedValue(undefined as never);

    const { client, screen } = await renderSettings();
    const { findByTestId, getByText, queryByText, unmount } = screen;
    const toggle = await findByTestId('sharing-toggle');

    await act(async () => {
      fireEvent(toggle, 'valueChange', true);
    });

    expect(toggle.props.value).toBe(true);
    expect(toggle.props.accessibilityState).toEqual({ busy: true });
    expect(getByText('Slår på delning…')).toBeTruthy();

    await act(async () => {
      grant({ granted: true, background: true });
    });

    await waitFor(() => expect(queryByText('Slår på delning…')).toBeNull());
    expect(mockUpsertLocation).toHaveBeenCalledTimes(1);
    await unmount();
    client.clear();
  });

  it('puts the switch back when sharing could not start', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    mockRequestLocationPermissions.mockResolvedValue({
      granted: false,
      background: false,
      reason: 'Nekad',
      blocked: false,
      cancelled: false,
    } as never);

    const { client, screen } = await renderSettings();
    const { findByTestId, unmount } = screen;
    const toggle = await findByTestId('sharing-toggle');

    await act(async () => {
      fireEvent(toggle, 'valueChange', true);
    });

    await waitFor(() => expect(toggle.props.value).toBe(false));
    expect(mockUpsertLocation).not.toHaveBeenCalled();
    await unmount();
    client.clear();
  });

  it('says so when sharing starts without background permission', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    mockRequestLocationPermissions.mockResolvedValue({
      granted: true,
      background: false,
    } as never);
    jest.mocked(Location.getLastKnownPositionAsync).mockResolvedValue({
      coords: { latitude: 59.3, longitude: 18.1 },
    } as never);
    mockUpsertLocation.mockResolvedValue(undefined as never);

    const { client, screen } = await renderSettings();
    const { findByTestId, unmount } = screen;
    const toggle = await findByTestId('sharing-toggle');

    await act(async () => {
      fireEvent(toggle, 'valueChange', true);
    });

    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe(
        'Dina kompisar ser dig när appen är öppen. Slå på "Dela även när appen är stängd" i Inställningar.',
      ),
    );
    expect(mockStartLocationSharing).not.toHaveBeenCalled();
    await unmount();
    client.clear();
  });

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

  it('shows an error and does not enable sharing when no cached location exists', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    mockRequestLocationPermissions.mockResolvedValue({ granted: true, background: true } as never);
    jest.mocked(Location.getLastKnownPositionAsync).mockResolvedValue(null);

    const { client, screen } = await renderSettings();
    const { findByTestId, unmount } = screen;
    const toggle = await findByTestId('sharing-toggle');

    await act(async () => {
      fireEvent(toggle, 'valueChange', true);
    });

    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe(
        'Kunde inte hitta var du är. Öppna kartan och testa igen.',
      ),
    );
    expect(mockUpsertLocation).not.toHaveBeenCalled();
    expect(mockStartLocationSharing).not.toHaveBeenCalled();
    await unmount();
    client.clear();
  });

  it('shows the Swedish denial reason and never upserts when permission is denied', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    mockRequestLocationPermissions.mockResolvedValue({
      granted: false,
      reason: 'Du behöver tillåta plats för att synas. Spökläget är kvar på.',
      blocked: false,
      cancelled: false,
    } as never);

    const { client, screen } = await renderSettings();
    const { findByTestId, unmount } = screen;
    const toggle = await findByTestId('sharing-toggle');

    await act(async () => {
      fireEvent(toggle, 'valueChange', true);
    });

    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe(
        'Du behöver tillåta plats för att synas. Spökläget är kvar på.',
      ),
    );
    expect(useToastStore.getState().toast?.action).toBeUndefined();
    expect(mockUpsertLocation).not.toHaveBeenCalled();
    expect(mockStartLocationSharing).not.toHaveBeenCalled();
    await unmount();
    client.clear();
  });

  it('stops sharing and persists the off-state when disabled', async () => {
    mockFetchMyLocation.mockResolvedValue({
      user_id: 'user-1',
      lat: 59.3,
      lng: 18.1,
      sharing_enabled: true,
      updated_at: new Date().toISOString(),
    } as never);
    mockStopLocationSharing.mockResolvedValue(undefined as never);
    mockSetLocationSharing.mockResolvedValue(undefined as never);

    const { client, screen } = await renderSettings();
    const { findByTestId, unmount } = screen;
    const toggle = await findByTestId('sharing-toggle');
    await waitFor(() => expect(toggle.props.value).toBe(true));

    await act(async () => {
      fireEvent(toggle, 'valueChange', false);
    });

    await waitFor(() => expect(mockSetLocationSharing).toHaveBeenCalledWith('user-1', false));
    expect(mockStopLocationSharing).toHaveBeenCalledTimes(1);
    expect(mockUpsertLocation).not.toHaveBeenCalled();
    await unmount();
    client.clear();
  });
});

describe('SettingsScreen approximate toggle', () => {
  it('is disabled while sharing is off', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);

    const { client, screen } = await renderSettings();
    const { findByTestId, unmount } = screen;
    const toggle = await findByTestId('approximate-toggle');

    expect(toggle.props.disabled).toBe(true);
    expect(toggle.props.value).toBe(false);
    await unmount();
    client.clear();
  });

  it('reflects the stored value and can be turned on while sharing is enabled', async () => {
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
    const { findByTestId, unmount } = screen;
    const toggle = await findByTestId('approximate-toggle');
    await waitFor(() => expect(toggle.props.disabled).toBe(false));

    await act(async () => {
      fireEvent(toggle, 'valueChange', true);
    });

    await waitFor(() => expect(mockSetLocationApproximate).toHaveBeenCalledWith('user-1', true));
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

  it('says what friends see when sharing is on and when it is approximate', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);

    const { client, screen } = await renderSettings();
    const { findByText, unmount } = screen;
    await findByText('På: kompisarna ser dig på kartan. Av: spökläge, ingen ser dig.');
    await findByText('Kompisarna ser bara ett område på ca 300 m, inte exakt var du är.');
    await unmount();
    client.clear();
  });

  it('shows the empty blocked text', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);

    const { client, screen } = await renderSettings();
    const { findByText, unmount } = screen;
    await findByText('Du har inte blockerat någon.');
    await unmount();
    client.clear();
  });
});

describe('SettingsScreen help section', () => {
  it('opens the problem report and saves the shake switch', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    const { useProblemReportStore, useShakeSetting } = require('@/store/problem-report');
    const { client, screen } = await renderSettings();

    await act(async () => {
      fireEvent.press(await screen.findByText('Rapportera ett problem'));
    });
    expect(useProblemReportStore.getState().draft).toEqual({
      source: 'settings',
      screen: 'settings',
      screenshotUri: null,
    });

    expect(useShakeSetting.getState().enabled).toBe(false);
    await act(async () => {
      fireEvent(screen.getByTestId('shake-toggle'), 'valueChange', true);
    });
    expect(useShakeSetting.getState().enabled).toBe(true);

    useProblemReportStore.getState().close();
    useShakeSetting.getState().setEnabled(false);
    await screen.unmount();
    client.clear();
  });
});
