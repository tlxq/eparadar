import { afterEach, describe, expect, it, jest } from '@jest/globals';
import * as Clipboard from 'expo-clipboard';
import { Share } from 'react-native';

import { showToast } from '@/store/toast';

import { inviteFriends } from '../invite';

jest.mock('@/store/toast', () => ({ showToast: jest.fn() }));

const platform = { ON_WEB: false };
jest.mock('@/lib/platform', () => ({
  get ON_WEB() {
    return platform.ON_WEB;
  },
}));

afterEach(() => {
  platform.ON_WEB = false;
  jest.restoreAllMocks();
});

describe('inviteFriends', () => {
  it('shares the invite message with the link', async () => {
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    await inviteFriends();
    expect(share).toHaveBeenCalledWith({
      message: expect.stringContaining('https://eparadar.se/testa'),
    });
  });

  it('copies the link when the browser cannot share', async () => {
    platform.ON_WEB = true;
    const share = jest.spyOn(Share, 'share');
    const copy = jest.spyOn(Clipboard, 'setStringAsync').mockResolvedValue(true);
    await inviteFriends();
    expect(share).not.toHaveBeenCalled();
    expect(copy).toHaveBeenCalledWith(expect.stringContaining('https://eparadar.se/testa'));
    expect(showToast).toHaveBeenCalledWith({ message: 'Länken är kopierad' });
  });
});
