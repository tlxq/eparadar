import { describe, expect, it, jest } from '@jest/globals';

const mockGetForeground = jest.fn<() => Promise<unknown>>();
const mockRequestForeground = jest.fn<() => Promise<unknown>>();
const mockGetBackground = jest.fn<() => Promise<unknown>>();
const mockStartUpdates = jest.fn<() => Promise<void>>();

jest.mock('@/lib/platform', () => ({ ON_WEB: true }));
jest.mock('@/lib/confirm', () => ({ confirm: () => Promise.resolve(true) }));
jest.mock('@/features/map/api', () => ({ upsertLocation: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-task-manager', () => ({
  defineTask: jest.fn(),
  isTaskRegisteredAsync: () => Promise.resolve(false),
}));
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: () => mockGetForeground(),
  requestForegroundPermissionsAsync: () => mockRequestForeground(),
  getBackgroundPermissionsAsync: () => mockGetBackground(),
  requestBackgroundPermissionsAsync: jest.fn(),
  startLocationUpdatesAsync: () => mockStartUpdates(),
}));

import { requestLocationPermissions, startLocationSharing } from '@/lib/location-task';
import { sharingStartedMessage } from '@/lib/location-sharing';

describe('location sharing on the web', () => {
  it('asks only for the browser permission and never starts a background task', async () => {
    mockGetForeground.mockResolvedValue({ status: 'prompt', canAskAgain: true });
    mockRequestForeground.mockResolvedValue({ status: 'granted', canAskAgain: true });
    mockGetBackground.mockResolvedValue({ status: 'granted', canAskAgain: true });

    expect(await requestLocationPermissions()).toEqual({ granted: true, background: false });
    expect(mockGetBackground).not.toHaveBeenCalled();

    await startLocationSharing();
    expect(mockStartUpdates).not.toHaveBeenCalled();
  });

  it('says friends see you and the spot updates while the tab is open', () => {
    expect(sharingStartedMessage(true)).toBe(
      'Dina polare ser dig. Din plats uppdateras medan fliken är öppen.',
    );
  });
});
