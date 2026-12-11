import { describe, expect, it, jest } from '@jest/globals';

const ANCHOR = Date.UTC(2026, 11, 11, 10, 0, 0);

jest.mock('@/lib/picture-run', () => ({
  PICTURE_RUN: true,
  PICTURE_NOW: Date.UTC(2026, 11, 11, 10, 0, 0),
}));

import { MAP_LABEL_SCRIPT } from '@/features/map/map-labels';
import { formatPostAge, MINUTE_MS, nowMs } from '@/lib/time';

describe('time in a picture run', () => {
  it('reads now from the picture hour, not the clock', () => {
    expect(nowMs()).toBe(ANCHOR);
  });

  it('measures relative times from the picture hour', () => {
    expect(formatPostAge(new Date(ANCHOR - 25 * MINUTE_MS).toISOString())).toBe('25 min');
  });

  it('gives the map the same now', () => {
    expect(MAP_LABEL_SCRIPT).toContain(`var PICTURE_NOW = ${ANCHOR};`);
  });
});
