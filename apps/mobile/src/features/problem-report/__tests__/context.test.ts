import { describe, expect, it } from '@jest/globals';

import { isShake, screenName, showsFriendsOnMap } from '@/features/problem-report/context';

describe('screenName', () => {
  it('drops route groups and keeps the route pattern', () => {
    expect(screenName(['(tabs)', 'karta'])).toBe('karta');
    expect(screenName(['chat', '[id]'])).toBe('chat/[id]');
  });

  it('names the root screen start', () => {
    expect(screenName([])).toBe('start');
    expect(screenName(['(tabs)'])).toBe('start');
  });
});

describe('showsFriendsOnMap', () => {
  it('is true only on the map tab', () => {
    expect(showsFriendsOnMap('karta')).toBe(true);
    expect(showsFriendsOnMap('chat/[id]')).toBe(false);
  });
});

describe('isShake', () => {
  it('ignores a phone at rest or carried', () => {
    expect(isShake(0, 0, 1)).toBe(false);
    expect(isShake(1, 1, 1.5)).toBe(false);
  });

  it('fires on a hard shake', () => {
    expect(isShake(2.4, 1, 1)).toBe(true);
  });
});
