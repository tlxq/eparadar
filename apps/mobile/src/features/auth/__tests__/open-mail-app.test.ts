import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Linking, Platform } from 'react-native';

const mockStart = jest.fn<(action: string, params: object) => Promise<object>>();
jest.mock('expo-intent-launcher', () => ({
  startActivityAsync: (action: string, params: object) => mockStart(action, params),
}));

import { openMailApp } from '@/features/auth/open-mail-app';

describe('openMailApp', () => {
  beforeEach(() => {
    mockStart.mockReset();
  });

  it('opens the mail app on Android', async () => {
    Platform.OS = 'android';
    mockStart.mockResolvedValue({});
    expect(await openMailApp()).toBe(true);
    expect(mockStart).toHaveBeenCalledWith('android.intent.action.MAIN', {
      category: 'android.intent.category.APP_EMAIL',
      flags: 0x10000000,
    });
  });

  it('says so when the phone has no mail app', async () => {
    Platform.OS = 'android';
    mockStart.mockRejectedValue(new Error('No Activity found'));
    expect(await openMailApp()).toBe(false);
  });

  it('opens Mail on iPhone', async () => {
    Platform.OS = 'ios';
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    expect(await openMailApp()).toBe(true);
    expect(open).toHaveBeenCalledWith('message://');
  });
});
