import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

const mockPush = jest.fn();
const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    navigate: (...args: unknown[]) => mockNavigate(...args),
  },
}));

jest.mock('@/store/auth', () => ({
  useAuthStore: (
    selector: (state: { session: { user: { id: string; email: string } } }) => unknown,
  ) => selector({ session: { user: { id: 'user-1', email: 'anna@example.com' } } }),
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

jest.mock('@/lib/location-permission', () => ({
  requestLocationPermissions: (...args: unknown[]) => mockRequestLocationPermissions(...args),
}));

const mockIsAdmin = jest.fn(() => ({ data: false }));
jest.mock('@/features/moderation/admin', () => ({
  useIsAdmin: () => mockIsAdmin(),
}));

jest.mock('expo-location', () => ({
  getLastKnownPositionAsync: jest.fn(),
  getBackgroundPermissionsAsync: jest.fn(),
  requestBackgroundPermissionsAsync: jest.fn(),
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
    expect(tree.indexOf('"admin-entry"')).toBeLessThan(tree.indexOf('"visibility-link"'));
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
    await screen.findByTestId('visibility-link');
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

describe('SettingsScreen account section', () => {
  it('shows the current address on the Byt e-post row', async () => {
    mockFetchMyLocation.mockResolvedValue(null as never);
    const { client, screen } = await renderSettings();
    const row = await screen.findByTestId('change-email');
    expect(row.props.accessibilityLabel).toBe('Byt e-post anna@example.com');
    await screen.unmount();
    client.clear();
  });
});

describe('SettingsScreen location', () => {
  it('has no background row and never asks for location while the app is closed', async () => {
    mockFetchMyLocation.mockResolvedValue({
      user_id: 'user-1',
      lat: 59.3,
      lng: 18.1,
      sharing_enabled: true,
      updated_at: new Date().toISOString(),
    } as never);

    const { client, screen } = await renderSettings();
    await screen.findByText('Synlig');
    expect(screen.queryByTestId('background-sharing')).toBeNull();
    expect(Location.getBackgroundPermissionsAsync).not.toHaveBeenCalled();
    expect(Location.requestBackgroundPermissionsAsync).not.toHaveBeenCalled();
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
});

describe('SettingsScreen visibility row', () => {
  it('shows Gömd till while hidden and opens the me menu on the map', async () => {
    const until = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
    mockFetchMyLocation.mockResolvedValue({
      user_id: 'user-1',
      lat: null,
      lng: null,
      sharing_enabled: true,
      hidden_until: until,
      updated_at: new Date().toISOString(),
    } as never);

    const { client, screen } = await renderSettings();
    const row = await screen.findByTestId('visibility-link');
    await screen.findByText(/^Gömd till \d{2}:\d{2}$/);
    await act(async () => {
      fireEvent.press(row);
    });
    expect(mockNavigate).toHaveBeenCalledWith({ pathname: '/karta', params: { meMenu: '1' } });
    await screen.unmount();
    client.clear();
  });

  it('shows Gömd while sharing is off', async () => {
    mockFetchMyLocation.mockResolvedValue({
      user_id: 'user-1',
      lat: null,
      lng: null,
      sharing_enabled: false,
      hidden_until: null,
      updated_at: new Date().toISOString(),
    } as never);
    const { client, screen } = await renderSettings();
    expect(await screen.findByText('Gömd')).toBeTruthy();
    await screen.unmount();
    client.clear();
  });
});

describe('SettingsScreen visibility row while the location is not known', () => {
  it('says Vet inte än when the location could not be loaded', async () => {
    mockFetchMyLocation.mockRejectedValue(new Error('offline') as never);
    const { client, screen } = await renderSettings();
    expect(await screen.findByText('Vet inte än')).toBeTruthy();
    expect(screen.queryByText('Gömd')).toBeNull();
    expect(screen.queryByText('Synlig')).toBeNull();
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
