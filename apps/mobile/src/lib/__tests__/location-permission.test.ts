import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockConfirm = jest.fn<(options: unknown) => Promise<boolean>>();
const mockGetForeground = jest.fn<() => Promise<unknown>>();
const mockRequestForeground = jest.fn<() => Promise<unknown>>();
const mockGetBackground = jest.fn<() => Promise<unknown>>();
const mockRequestBackground = jest.fn<() => Promise<unknown>>();
const mockStartUpdates = jest.fn<() => Promise<void>>();
const mockIsRegistered = jest.fn<() => Promise<boolean>>();

jest.mock('@/lib/confirm', () => ({ confirm: (options: unknown) => mockConfirm(options) }));
jest.mock('@/features/map/api', () => ({ upsertLocation: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-task-manager', () => ({
  defineTask: jest.fn(),
  isTaskRegisteredAsync: () => mockIsRegistered(),
}));
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: () => mockGetForeground(),
  requestForegroundPermissionsAsync: () => mockRequestForeground(),
  getBackgroundPermissionsAsync: () => mockGetBackground(),
  requestBackgroundPermissionsAsync: () => mockRequestBackground(),
  startLocationUpdatesAsync: () => mockStartUpdates(),
}));

import {
  requestBackgroundLocation,
  requestLocationPermissions,
  startLocationSharing,
} from '@/lib/location-task';

const granted = { status: 'granted', canAskAgain: true };
const askable = { status: 'undetermined', canAskAgain: true };
const blocked = { status: 'denied', canAskAgain: false };

beforeEach(() => {
  jest.clearAllMocks();
  mockConfirm.mockResolvedValue(true);
  mockIsRegistered.mockResolvedValue(false);
});

describe('requestLocationPermissions', () => {
  it('works with foreground permission only', async () => {
    mockGetForeground.mockResolvedValue(askable);
    mockRequestForeground.mockResolvedValue(granted);
    mockGetBackground.mockResolvedValue(askable);
    mockRequestBackground.mockResolvedValue({ status: 'denied', canAskAgain: true });

    const result = await requestLocationPermissions();

    expect(result).toEqual({ granted: true, background: false });
    expect(mockConfirm).toHaveBeenCalledTimes(2);
  });

  it('goes straight to the system dialog when the screen already explained it', async () => {
    mockGetForeground.mockResolvedValue(askable);
    mockRequestForeground.mockResolvedValue(granted);
    mockGetBackground.mockResolvedValue(askable);
    mockConfirm.mockResolvedValue(false);

    const result = await requestLocationPermissions({ explained: true });

    expect(result).toEqual({ granted: true, background: false });
    expect(mockConfirm).toHaveBeenCalledTimes(1);
    expect(mockConfirm).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Dela även när appen är stängd?' }),
    );
  });

  it('keeps foreground-only sharing when the background disclosure is declined', async () => {
    mockGetForeground.mockResolvedValue(askable);
    mockRequestForeground.mockResolvedValue(granted);
    mockGetBackground.mockResolvedValue(askable);
    mockConfirm.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

    const result = await requestLocationPermissions();

    expect(result).toEqual({ granted: true, background: false });
    expect(mockRequestBackground).not.toHaveBeenCalled();
  });

  it('asks in the app before each system dialog for first-time sharing', async () => {
    const order: string[] = [];
    mockGetForeground.mockResolvedValue(askable);
    mockGetBackground.mockResolvedValue(askable);
    mockConfirm.mockImplementation(async () => {
      order.push('confirm');
      return true;
    });
    mockRequestForeground.mockImplementation(async () => {
      order.push('foreground');
      return granted;
    });
    mockRequestBackground.mockImplementation(async () => {
      order.push('background');
      return granted;
    });

    await requestLocationPermissions();

    expect(order).toEqual(['confirm', 'foreground', 'confirm', 'background']);
  });

  it('shows the explainer before the system dialog', async () => {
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
    mockGetBackground.mockResolvedValue(granted);

    await requestLocationPermissions();

    expect(order).toEqual(['confirm', 'system']);
  });

  it('upgrades to background after the disclosure', async () => {
    mockGetForeground.mockResolvedValue(askable);
    mockRequestForeground.mockResolvedValue(granted);
    mockGetBackground.mockResolvedValue(askable);
    mockRequestBackground.mockResolvedValue(granted);

    const result = await requestLocationPermissions();

    expect(result).toEqual({ granted: true, background: true });
    expect(mockRequestBackground).toHaveBeenCalledTimes(1);
  });

  it('does not ask again when foreground is already granted', async () => {
    mockGetForeground.mockResolvedValue(granted);
    mockGetBackground.mockResolvedValue(askable);

    const result = await requestLocationPermissions();

    expect(result).toEqual({ granted: true, background: false });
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

describe('requestBackgroundLocation', () => {
  it('explains, then asks the system', async () => {
    mockGetBackground.mockResolvedValue(askable);
    mockRequestBackground.mockResolvedValue(granted);

    const result = await requestBackgroundLocation();

    expect(result).toEqual({ granted: true });
    expect(mockConfirm).toHaveBeenCalledTimes(1);
  });

  it('does nothing when the person says not now', async () => {
    mockGetBackground.mockResolvedValue(askable);
    mockConfirm.mockResolvedValue(false);

    const result = await requestBackgroundLocation();

    expect(result).toMatchObject({ granted: false, cancelled: true });
    expect(mockRequestBackground).not.toHaveBeenCalled();
  });

  it('points to settings when the system cannot ask again', async () => {
    mockGetBackground.mockResolvedValue(blocked);

    const result = await requestBackgroundLocation();

    expect(result).toMatchObject({ granted: false, blocked: true });
    expect(mockConfirm).not.toHaveBeenCalled();
    expect(mockRequestBackground).not.toHaveBeenCalled();
  });
});

describe('startLocationSharing', () => {
  it('does not start the background task without background permission', async () => {
    mockGetBackground.mockResolvedValue(askable);

    await startLocationSharing();

    expect(mockStartUpdates).not.toHaveBeenCalled();
  });

  it('starts the background task with background permission', async () => {
    mockGetBackground.mockResolvedValue(granted);

    await startLocationSharing();

    expect(mockStartUpdates).toHaveBeenCalledTimes(1);
  });
});
