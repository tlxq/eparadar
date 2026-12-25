import { describe, expect, it } from '@jest/globals';

import { COLLAPSE_MIN_RANGE, collapseProgress } from '@/hooks/use-collapsing-header';

const DISTANCE = 100;

describe('collapseProgress', () => {
  it('is 0 at the top', () => {
    expect(collapseProgress(0, DISTANCE, false)).toBe(0);
  });

  it('is halfway at half the distance', () => {
    expect(collapseProgress(DISTANCE / 2, DISTANCE, false)).toBe(0.5);
  });

  it('stops at 1 past the end', () => {
    expect(collapseProgress(DISTANCE * 3, DISTANCE, false)).toBe(1);
  });

  it('stays 0 on a negative offset from pulling down', () => {
    expect(collapseProgress(-40, DISTANCE, false)).toBe(0);
    expect(collapseProgress(-40, DISTANCE, true)).toBe(0);
  });

  it('jumps from 0 to 1 over the switch point with reduced motion', () => {
    expect(collapseProgress(COLLAPSE_MIN_RANGE, DISTANCE, true)).toBe(0);
    expect(collapseProgress(COLLAPSE_MIN_RANGE + 1, DISTANCE, true)).toBe(1);
  });

  it('uses the minimum range while the header is not measured', () => {
    expect(collapseProgress(COLLAPSE_MIN_RANGE / 2, 0, false)).toBe(0.5);
    expect(collapseProgress(COLLAPSE_MIN_RANGE * 2, 0, false)).toBe(1);
  });
});
