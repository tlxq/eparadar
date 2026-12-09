import { describe, expect, it } from '@jest/globals';

import { hiddenFriendCount } from '@/features/map/use-map-filters';

describe('hiddenFriendCount', () => {
  it('counts sharing friends while the friends layer is off', () => {
    expect(hiddenFriendCount([{}, {}], ['friends'])).toBe(2);
  });

  it('is zero while the friends layer is on', () => {
    expect(hiddenFriendCount([{}, {}], ['ragg'])).toBe(0);
  });

  it('is zero when no friend is sharing', () => {
    expect(hiddenFriendCount([], ['friends'])).toBe(0);
  });
});
