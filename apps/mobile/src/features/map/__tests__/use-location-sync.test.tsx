import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { AppState } from 'react-native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';

let mockLocation: { sharing_enabled: boolean; hidden_until: string | null } | null = null;
const mockSync = jest.fn();
const mockExpiry = jest.fn();
const mockRemove = jest.fn();
const mockWatch =
  jest.fn<
    (options: unknown, callback: (update: unknown) => void) => Promise<{ remove: () => void }>
  >();

jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'user-1' }));
jest.mock('@/features/map/hooks', () => ({ useMyLocation: () => ({ data: mockLocation }) }));
jest.mock('@/features/map/use-hide-expiry', () => ({
  useHideExpiry: (until: unknown) => mockExpiry(until),
}));
jest.mock('@/features/map/use-foreground-location-sync', () => ({
  useForegroundLocationSync: (args: unknown) => mockSync(args),
}));
const mockPermission = jest.fn<() => Promise<{ status: string }>>();
const mockTurnSharingOff = jest.fn<(userId: string) => Promise<void>>();
jest.mock('@/features/map/location-sharing', () => ({
  turnSharingOff: (userId: string) => mockTurnSharingOff(userId),
}));
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: () => mockPermission(),
  watchPositionAsync: (options: unknown, callback: (update: unknown) => void) =>
    mockWatch(options, callback),
}));

import { useLocationSync } from '@/features/map/use-location-sync';
import { useToastStore } from '@/store/toast';
import { createTestQueryClient } from '@/test-utils/query-client';

function wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
}

let changeListener: ((state: string) => void) | null = null;

beforeEach(() => {
  jest.clearAllMocks();
  mockLocation = null;
  mockWatch.mockResolvedValue({ remove: mockRemove });
  mockPermission.mockResolvedValue({ status: 'granted' });
  mockTurnSharingOff.mockResolvedValue(undefined);
  useToastStore.setState({ toast: null });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    changeListener = listener as (state: string) => void;
    return { remove: jest.fn() } as never;
  });
});

function lastSync() {
  return mockSync.mock.calls.at(-1)?.[0] as { enabled: boolean; position: unknown };
}

describe('useLocationSync', () => {
  it('does not watch the position while sharing is off', async () => {
    await renderHook(() => useLocationSync(), { wrapper });
    expect(mockWatch).not.toHaveBeenCalled();
    expect(lastSync().enabled).toBe(false);
    expect(mockExpiry).toHaveBeenLastCalledWith(null);
  });

  it('sends positions while sharing and stops when the app goes to the background', async () => {
    mockLocation = { sharing_enabled: true, hidden_until: null };
    await renderHook(() => useLocationSync(), { wrapper });
    await act(async () => {});

    expect(mockWatch).toHaveBeenCalledTimes(1);
    const callback = mockWatch.mock.calls[0][1];
    await act(async () => {
      callback({ coords: { latitude: 59.3, longitude: 18.1, speed: 0, heading: null } });
    });
    expect(lastSync()).toMatchObject({ enabled: true, position: { lat: 59.3, lng: 18.1 } });

    await act(async () => {
      changeListener?.('background');
    });
    expect(mockRemove).toHaveBeenCalledTimes(1);
    expect(lastSync()).toMatchObject({ enabled: false, position: null });

    await act(async () => {
      changeListener?.('active');
    });
    expect(mockWatch).toHaveBeenCalledTimes(2);
  });

  it('sends nothing while hidden and watches the hide timer', async () => {
    const until = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
    mockLocation = { sharing_enabled: true, hidden_until: until };
    await renderHook(() => useLocationSync(), { wrapper });
    await act(async () => {});
    expect(mockWatch).not.toHaveBeenCalled();
    expect(lastSync().enabled).toBe(false);
    expect(mockExpiry).toHaveBeenLastCalledWith(until);
  });

  it('sends again once the hide time has passed', async () => {
    mockLocation = {
      sharing_enabled: true,
      hidden_until: new Date(Date.now() - 60 * 1000).toISOString(),
    };
    await renderHook(() => useLocationSync(), { wrapper });
    await act(async () => {});
    expect(mockWatch).toHaveBeenCalledTimes(1);
    expect(mockExpiry).toHaveBeenLastCalledWith(null);
  });

  it('hides you when location is turned off in the phone settings', async () => {
    mockLocation = { sharing_enabled: true, hidden_until: null };
    mockPermission.mockResolvedValue({ status: 'denied' });
    await renderHook(() => useLocationSync(), { wrapper });
    await waitFor(() => expect(mockTurnSharingOff).toHaveBeenCalledWith('user-1'));
    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe(
        'Platsen är avstängd i telefonens inställningar, så du är gömd.',
      ),
    );
  });

  it('keeps going when hiding fails after permission is gone', async () => {
    mockLocation = { sharing_enabled: true, hidden_until: null };
    mockPermission.mockResolvedValue({ status: 'denied' });
    mockTurnSharingOff.mockRejectedValue(new Error('offline'));
    const unhandled: unknown[] = [];
    const listener = (reason: unknown) => unhandled.push(reason);
    process.on('unhandledRejection', listener);
    await renderHook(() => useLocationSync(), { wrapper });
    await waitFor(() => expect(mockTurnSharingOff).toHaveBeenCalled());
    await act(async () => {
      await new Promise((resolve) => setImmediate(resolve));
    });
    process.off('unhandledRejection', listener);
    expect(unhandled).toEqual([]);
  });
});
