import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { AppState } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';

let mockLocation: { sharing_enabled: boolean; sharing_until: string | null } | null = null;
const mockSync = jest.fn();
const mockExpiry = jest.fn();
const mockRemove = jest.fn();
const mockWatch =
  jest.fn<
    (options: unknown, callback: (update: unknown) => void) => Promise<{ remove: () => void }>
  >();

jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'user-1' }));
jest.mock('@/features/map/hooks', () => ({ useMyLocation: () => ({ data: mockLocation }) }));
jest.mock('@/features/map/use-sharing-expiry', () => ({
  useSharingExpiry: (until: unknown) => mockExpiry(until),
}));
jest.mock('@/features/map/use-foreground-location-sync', () => ({
  useForegroundLocationSync: (args: unknown) => mockSync(args),
}));
jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  watchPositionAsync: (options: unknown, callback: (update: unknown) => void) =>
    mockWatch(options, callback),
}));

import { useWebLocationSync } from '@/features/map/use-web-location-sync';

let changeListener: ((state: string) => void) | null = null;

beforeEach(() => {
  jest.clearAllMocks();
  mockLocation = null;
  mockWatch.mockResolvedValue({ remove: mockRemove });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    changeListener = listener as (state: string) => void;
    return { remove: jest.fn() } as never;
  });
});

function lastSync() {
  return mockSync.mock.calls.at(-1)?.[0] as { enabled: boolean; position: unknown };
}

describe('useWebLocationSync', () => {
  it('does not watch the position while sharing is off', async () => {
    await renderHook(() => useWebLocationSync());
    expect(mockWatch).not.toHaveBeenCalled();
    expect(lastSync().enabled).toBe(false);
    expect(mockExpiry).toHaveBeenLastCalledWith(null);
  });

  it('sends positions while sharing and stops when the tab is hidden', async () => {
    mockLocation = { sharing_enabled: true, sharing_until: '2030-01-01T00:00:00Z' };
    await renderHook(() => useWebLocationSync());
    await act(async () => {});

    expect(mockWatch).toHaveBeenCalledTimes(1);
    expect(mockExpiry).toHaveBeenLastCalledWith('2030-01-01T00:00:00Z');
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
});
