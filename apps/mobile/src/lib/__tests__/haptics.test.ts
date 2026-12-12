import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as ExpoHaptics from 'expo-haptics';

import { haptic, hapticMap } from '@/lib/haptics';

jest.unmock('@/lib/haptics');

describe('haptics', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('has a feel for the key moments only', () => {
    expect(Object.keys(hapticMap).sort()).toEqual(
      ['error', 'friendAccepted', 'ghostOn', 'joined', 'refreshCaught', 'sent', 'sharingOn'].sort(),
    );
  });

  it('plays an impact for a send and a notification for an error', () => {
    const impact = jest.spyOn(ExpoHaptics, 'impactAsync').mockResolvedValue(undefined);
    const notify = jest.spyOn(ExpoHaptics, 'notificationAsync').mockResolvedValue(undefined);
    haptic('sent');
    expect(impact).toHaveBeenCalledWith(ExpoHaptics.ImpactFeedbackStyle.Light);
    haptic('error');
    expect(notify).toHaveBeenCalledWith(ExpoHaptics.NotificationFeedbackType.Error);
  });
});
