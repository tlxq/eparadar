import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as Location from 'expo-location';

import { locationGranted } from '@/features/map/use-device-position';

jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
}));

type PermissionMock = jest.Mock<() => Promise<{ status: string }>>;

const read = Location.getForegroundPermissionsAsync as unknown as PermissionMock;
const request = Location.requestForegroundPermissionsAsync as unknown as PermissionMock;

describe('locationGranted', () => {
  beforeEach(() => {
    read.mockReset();
    request.mockReset();
  });

  it('never shows the phone prompt when the map only opens', async () => {
    read.mockResolvedValue({ status: 'undetermined' });
    expect(await locationGranted({ ask: false })).toBe(false);
    expect(request).not.toHaveBeenCalled();
  });

  it('asks when someone taps to find themselves', async () => {
    read.mockResolvedValue({ status: 'undetermined' });
    request.mockResolvedValue({ status: 'granted' });
    expect(await locationGranted({ ask: true })).toBe(true);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('does not ask again once allowed', async () => {
    read.mockResolvedValue({ status: 'granted' });
    expect(await locationGranted({ ask: true })).toBe(true);
    expect(request).not.toHaveBeenCalled();
  });
});
