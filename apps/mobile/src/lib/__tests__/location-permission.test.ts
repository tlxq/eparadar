import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockConfirm = jest.fn<(options: unknown) => Promise<boolean>>();
const mockGetForeground = jest.fn<() => Promise<unknown>>();
const mockRequestForeground = jest.fn<() => Promise<unknown>>();
const mockRequestBackground = jest.fn<() => Promise<unknown>>();

jest.mock('@/lib/confirm', () => ({ confirm: (options: unknown) => mockConfirm(options) }));
jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: () => mockGetForeground(),
  requestForegroundPermissionsAsync: () => mockRequestForeground(),
  requestBackgroundPermissionsAsync: () => mockRequestBackground(),
}));

import { requestLocationPermissions } from '@/lib/location-permission';

const granted = { status: 'granted', canAskAgain: true };
const askable = { status: 'undetermined', canAskAgain: true };
const blocked = { status: 'denied', canAskAgain: false };

beforeEach(() => {
  jest.clearAllMocks();
  mockConfirm.mockResolvedValue(true);
});

describe('requestLocationPermissions', () => {
  it('explains, then asks only for the app-open permission', async () => {
    const order: string[] = [];
    mockGetForeground.mockResolvedValue(askable);
    mockConfirm.mockImplementation(async () => {
      order.push('confirm');
      return true;
    });
    mockRequestForeground.mockImplementation(async () => {
      order.push('system');
      return granted;
    });

    const result = await requestLocationPermissions();

    expect(result).toEqual({ granted: true });
    expect(order).toEqual(['confirm', 'system']);
    expect(mockRequestBackground).not.toHaveBeenCalled();
  });

  it('goes straight to the system dialog when the screen already explained it', async () => {
    mockGetForeground.mockResolvedValue(askable);
    mockRequestForeground.mockResolvedValue(granted);

    const result = await requestLocationPermissions({ explained: true });

    expect(result).toEqual({ granted: true });
    expect(mockConfirm).not.toHaveBeenCalled();
  });

  it('does not ask again when the permission is already granted', async () => {
    mockGetForeground.mockResolvedValue(granted);

    const result = await requestLocationPermissions();

    expect(result).toEqual({ granted: true });
    expect(mockConfirm).not.toHaveBeenCalled();
    expect(mockRequestForeground).not.toHaveBeenCalled();
  });

  it('stops quietly when the explainer is cancelled', async () => {
    mockGetForeground.mockResolvedValue(askable);
    mockConfirm.mockResolvedValue(false);

    const result = await requestLocationPermissions();

    expect(result).toMatchObject({ granted: false, cancelled: true, blocked: false });
    expect(mockRequestForeground).not.toHaveBeenCalled();
  });

  it('reports a denied system dialog without blocking', async () => {
    mockGetForeground.mockResolvedValue(askable);
    mockRequestForeground.mockResolvedValue({ status: 'denied', canAskAgain: true });

    const result = await requestLocationPermissions();

    expect(result).toMatchObject({ granted: false, blocked: false, cancelled: false });
  });

  it('points to settings when the permission is blocked', async () => {
    mockGetForeground.mockResolvedValue(blocked);

    const result = await requestLocationPermissions();

    expect(result).toMatchObject({ granted: false, blocked: true });
    expect(mockConfirm).not.toHaveBeenCalled();
    expect(mockRequestForeground).not.toHaveBeenCalled();
  });
});
