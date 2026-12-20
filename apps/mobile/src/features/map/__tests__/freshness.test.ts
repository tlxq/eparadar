import { describe, expect, it } from '@jest/globals';

import { FRESH_MS, isPositionFresh } from '@/features/map/freshness';

describe('isPositionFresh', () => {
  const now = Date.parse('2026-12-20T12:00:00Z');

  it('is fresh just under the window', () => {
    expect(isPositionFresh(new Date(now - FRESH_MS + 1000).toISOString(), now)).toBe(true);
  });

  it('is not fresh at the window', () => {
    expect(isPositionFresh(new Date(now - FRESH_MS).toISOString(), now)).toBe(false);
  });

  it('is not fresh without a time', () => {
    expect(isPositionFresh(null, now)).toBe(false);
    expect(isPositionFresh('nonsense', now)).toBe(false);
  });
});
