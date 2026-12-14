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
const mockSetUntil = jest.fn<(userId: string, until: string) => Promise<void>>();
const mockOnLeave = jest.fn();
const mockSetQueryData = jest.fn();
jest.mock('@/features/map/api', () => ({
  setSharingUntil: (userId: string, until: string) => mockSetUntil(userId, until),
  setSharingUntilOnLeave: (...args: unknown[]) => mockOnLeave(...args),
}));
jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: { getSession: () => Promise.resolve({ data: { session: { access_token: 'token-1' } } }) },
  },
}));
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ setQueryData: mockSetQueryData }),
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
  mockSetUntil.mockResolvedValue(undefined);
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

  it('renews a web lease every minute while the tab is visible', async () => {
    jest.useFakeTimers({ now: new Date('2030-01-01T12:00:00Z') });
    try {
      mockLocation = { sharing_enabled: true, sharing_until: '2030-01-01T12:02:00.000Z' };
      await renderHook(() => useWebLocationSync());
      await act(async () => {});
      expect(mockSetUntil).toHaveBeenLastCalledWith('user-1', '2030-01-01T12:02:00.000Z');
      expect(mockSetQueryData).toHaveBeenCalledWith(['myLocation', 'user-1'], expect.any(Function));

      await act(async () => {
        jest.advanceTimersByTime(60 * 1000);
      });
      expect(mockSetUntil).toHaveBeenLastCalledWith('user-1', '2030-01-01T12:03:00.000Z');

      await act(async () => {
        changeListener?.('background');
      });
      const calls = mockSetUntil.mock.calls.length;
      await act(async () => {
        jest.advanceTimersByTime(5 * 60 * 1000);
      });
      expect(mockSetUntil).toHaveBeenCalledTimes(calls);
    } finally {
      jest.useRealTimers();
    }
  });

  it('leaves a longer share from the phone alone', async () => {
    mockLocation = { sharing_enabled: true, sharing_until: '2099-01-01T00:00:00Z' };
    await renderHook(() => useWebLocationSync());
    await act(async () => {});
    expect(mockSetUntil).not.toHaveBeenCalled();
  });

  it('ends the share soon after the tab closes', async () => {
    mockLocation = {
      sharing_enabled: true,
      sharing_until: new Date(Date.now() + 2 * 60 * 1000).toISOString(),
    };
    const listeners: Record<string, () => void> = {};
    Object.assign(window, {
      addEventListener: (type: string, listener: () => void) => {
        listeners[type] = listener;
      },
      removeEventListener: jest.fn(),
    });
    await renderHook(() => useWebLocationSync());
    await act(async () => {});

    const before = Date.now();
    await act(async () => {
      listeners.pagehide?.();
    });
    expect(mockOnLeave).toHaveBeenCalledWith('user-1', 'token-1', expect.any(String));
    const until = new Date(mockOnLeave.mock.calls[0][2] as string).getTime();
    expect(until - before).toBeLessThanOrEqual(16 * 1000);
  });
});
