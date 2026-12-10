import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const calls: string[] = [];
const mockEq = jest.fn(async (_col: string, _val: string) => {
  calls.push('delete token');
  return { error: null };
});
const mockFrom = jest.fn((_table: string) => ({ delete: () => ({ eq: mockEq }) }));
const mockSignOut = jest.fn(async () => {
  calls.push('end session');
  return { error: null };
});

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: (table: string) => mockFrom(table),
    auth: { signOut: () => mockSignOut() },
  },
}));
jest.mock('expo-constants', () => ({ expoConfig: { extra: { eas: { projectId: 'p' } } } }));
jest.mock('expo-linking', () => ({ createURL: (path: string) => 'eparadar:/' + path }));
jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/lib/confirm', () => ({ confirm: jest.fn() }));
jest.mock('@/lib/captcha', () => ({ requestCaptchaToken: async () => 'tok-1' }));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  deleteNotificationChannelAsync: jest.fn(() => Promise.resolve()),
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[phone]' })),
}));

import { signOut } from '@/features/auth/api';

describe('signing out', () => {
  beforeEach(() => {
    calls.length = 0;
    jest.clearAllMocks();
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
  });

  it("deletes this phone's push token before ending the session", async () => {
    await signOut();
    expect(mockFrom).toHaveBeenCalledWith('push_tokens');
    expect(mockEq).toHaveBeenCalledWith('token', 'ExponentPushToken[phone]');
    expect(calls).toEqual(['delete token', 'end session']);
  });

  it('still signs out when the token cannot be deleted', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockEq.mockResolvedValueOnce({ error: new Error('offline') } as never);
    await signOut();
    expect(mockSignOut).toHaveBeenCalled();
  });

  it('skips the token when notifications are off', async () => {
    jest
      .mocked(Notifications.getPermissionsAsync)
      .mockResolvedValueOnce({ status: 'denied' } as never);
    await signOut();
    expect(mockFrom).not.toHaveBeenCalled();
    expect(mockSignOut).toHaveBeenCalled();
  });
});
