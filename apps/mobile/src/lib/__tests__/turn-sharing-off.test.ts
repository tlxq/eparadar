import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const calls: string[] = [];
const mockSetLocationSharing = jest.fn<(userId: string, enabled: boolean) => Promise<void>>();
const mockStopQuietly = jest.fn<() => Promise<void>>();

jest.mock('@/features/map/api', () => ({
  setLocationSharing: (userId: string, enabled: boolean) => mockSetLocationSharing(userId, enabled),
  upsertLocation: jest.fn(),
}));
jest.mock('@/lib/location-task', () => ({
  requestLocationPermissions: jest.fn(),
  startLocationSharing: jest.fn(),
  stopLocationSharingQuietly: () => mockStopQuietly(),
}));

import { turnSharingOff } from '@/lib/location-sharing';

beforeEach(() => {
  calls.length = 0;
  jest.clearAllMocks();
  mockSetLocationSharing.mockImplementation(async () => {
    calls.push('write');
  });
  mockStopQuietly.mockImplementation(async () => {
    calls.push('stop');
  });
});

describe('turnSharingOff', () => {
  it('writes the flag first and stops the device task after', async () => {
    await turnSharingOff('user-1');
    expect(mockSetLocationSharing).toHaveBeenCalledWith('user-1', false);
    expect(calls).toEqual(['write', 'stop']);
  });

  it('still stops the device task when the write fails, and passes the error on', async () => {
    mockSetLocationSharing.mockRejectedValue(new Error('offline'));
    await expect(turnSharingOff('user-1')).rejects.toThrow('offline');
    expect(mockStopQuietly).toHaveBeenCalledTimes(1);
  });
});
