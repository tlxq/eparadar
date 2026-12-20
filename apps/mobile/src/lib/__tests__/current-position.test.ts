import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

jest.mock('expo-location', () => ({
  getLastKnownPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  Accuracy: { Balanced: 3 },
}));
jest.mock('@/features/map/api', () => ({
  setLocationSharing: jest.fn(),
  upsertLocation: jest.fn(),
}));
jest.mock('@/lib/location-permission', () => ({
  requestLocationPermissions: jest.fn(async () => ({ granted: true })),
}));

import * as Location from 'expo-location';
import { upsertLocation } from '@/features/map/api';
import { currentPosition, POSITION_TIMEOUT_MS } from '@/lib/current-position';
import { enableLocationSharing } from '@/features/map/location-sharing';

const here = { coords: { latitude: 59.3, longitude: 18.1 } };

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(Location.getLastKnownPositionAsync).mockResolvedValue(null as never);
});
afterEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
});

describe('currentPosition', () => {
  it('gives the position', async () => {
    jest.mocked(Location.getCurrentPositionAsync).mockResolvedValue(here as never);
    await expect(currentPosition()).resolves.toBe(here);
  });

  it('gives up when the phone or browser never answers', async () => {
    jest.mocked(Location.getCurrentPositionAsync).mockReturnValue(new Promise(() => {}) as never);
    const result = currentPosition();
    jest.advanceTimersByTime(POSITION_TIMEOUT_MS);
    await expect(result).resolves.toBeNull();
  });

  it('gives null when finding the position fails', async () => {
    jest.mocked(Location.getCurrentPositionAsync).mockRejectedValue(new Error('code 3') as never);
    await expect(currentPosition()).resolves.toBeNull();
  });
});

describe('enableLocationSharing', () => {
  it('says the position was not found when it never comes', async () => {
    jest.mocked(Location.getCurrentPositionAsync).mockReturnValue(new Promise(() => {}) as never);
    const result = enableLocationSharing('user-1');
    await jest.advanceTimersByTimeAsync(POSITION_TIMEOUT_MS);
    await expect(result).resolves.toEqual({
      ok: false,
      reason: 'Kunde inte hitta var du är. Öppna kartan och testa igen.',
      blocked: false,
      cancelled: false,
    });
    expect(upsertLocation).not.toHaveBeenCalled();
  });
});
