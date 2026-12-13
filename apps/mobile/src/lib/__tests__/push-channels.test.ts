import { describe, expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import { PUSH_CHANNELS, setupPushChannels } from '@/lib/push-notifications';

jest.mock('expo-constants', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/confirm', () => ({ confirm: jest.fn() }));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  deleteNotificationChannelAsync: jest.fn(() => Promise.resolve()),
}));

describe('push channels', () => {
  it('has one channel per notification setting, named like the setting', () => {
    expect(PUSH_CHANNELS.map((c) => c.id).sort()).toEqual([
      'comments',
      'friend_requests',
      'meets',
      'messages',
    ]);
    expect(PUSH_CHANNELS.find((c) => c.id === 'messages')).toMatchObject({
      name: 'Meddelanden',
      importance: AndroidImportance.HIGH,
    });
  });

  it('creates the channels on Android and removes the old default one', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    jest.mocked(Notifications.setNotificationChannelAsync).mockClear();
    await setupPushChannels();
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledTimes(4);
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      'friend_requests',
      expect.objectContaining({ name: 'Förfrågningar från polare' }),
    );
    expect(Notifications.deleteNotificationChannelAsync).toHaveBeenCalledWith('default');
  });
});
