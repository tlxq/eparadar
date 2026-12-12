import { describe, expect, it, jest } from '@jest/globals';
import { Share } from 'react-native';

import { inviteFriends } from '../invite';

describe('inviteFriends', () => {
  it('shares the invite message with the link', async () => {
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    await inviteFriends();
    expect(share).toHaveBeenCalledWith({
      message: expect.stringContaining('https://eparadar.se/testa'),
    });
    share.mockRestore();
  });
});
