import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Linking, Platform } from 'react-native';
import * as Location from 'expo-location';

import { fixLocationAccess } from '@/features/map/use-device-position';

jest.mock('expo-router/react-navigation', () => ({ useIsFocused: () => true }));

jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
}));

type Mocked = jest.Mock<() => Promise<unknown>>;

describe('fixLocationAccess on the web', () => {
  beforeEach(() => {
    Platform.OS = 'web';
    jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  });

  it('asks the browser again instead of opening phone settings when blocked', async () => {
    (Location.requestForegroundPermissionsAsync as unknown as Mocked).mockResolvedValue({
      status: 'granted',
    });
    (Location.getForegroundPermissionsAsync as unknown as Mocked).mockResolvedValue({
      status: 'granted',
      canAskAgain: true,
    });
    (Location.hasServicesEnabledAsync as unknown as Mocked).mockResolvedValue(true);

    expect(await fixLocationAccess('blocked')).toBe(true);
    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(Linking.openSettings).not.toHaveBeenCalled();
  });
});
