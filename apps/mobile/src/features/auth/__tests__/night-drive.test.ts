import { describe, expect, it } from '@jest/globals';

import {
  clipTime,
  coverPoint,
  headlightsAt,
  lampRadius,
  NIGHT_DRIVE,
} from '@/features/auth/night-drive';

describe('headlightsAt', () => {
  it('keeps the right lamp one lamp gap from the left', () => {
    const [left, right] = headlightsAt(3.1);
    expect(right.x - left.x).toBeCloseTo(NIGHT_DRIVE.lampGap);
    expect(right.y).toBe(left.y);
  });

  it('loops with the clip', () => {
    expect(headlightsAt(1.3)).toEqual(headlightsAt(1.3 + NIGHT_DRIVE.seconds));
    expect(headlightsAt(-0.5)).toEqual(headlightsAt(NIGHT_DRIVE.seconds - 0.5));
  });

  it('plays back the way it came', () => {
    expect(headlightsAt(NIGHT_DRIVE.seconds / 2 + 1.2)).toEqual(
      headlightsAt(NIGHT_DRIVE.seconds / 2 - 1.2),
    );
  });
});

describe('clipTime', () => {
  const half = NIGHT_DRIVE.seconds / 2;
  const ease = half - NIGHT_DRIVE.clipSeconds;

  it('runs the clip forward, then back to the start', () => {
    expect(clipTime(0)).toBe(0);
    expect(clipTime(half)).toBeCloseTo(NIGHT_DRIVE.clipSeconds);
    expect(clipTime(NIGHT_DRIVE.seconds)).toBe(0);
  });

  it('slows to a stop at each turn', () => {
    const tick = 1 / 240;
    expect(clipTime(tick) - clipTime(0)).toBeLessThan(tick / 100);
    expect(clipTime(half) - clipTime(half - tick)).toBeLessThan(tick / 100);
  });

  it('plays at normal speed between the turns', () => {
    expect(clipTime(2) - clipTime(1.5)).toBeCloseTo(0.5);
  });

  it('has no jump where the ease meets normal speed', () => {
    expect(clipTime(ease + 1e-6) - clipTime(ease - 1e-6)).toBeLessThan(1e-5);
    expect(clipTime(half - ease + 1e-6) - clipTime(half - ease - 1e-6)).toBeLessThan(1e-5);
  });
});

describe('coverPoint', () => {
  it('maps onto a screen the same shape as the clip', () => {
    expect(coverPoint({ x: 0.5, y: 0.25 }, 270, 480)).toEqual({ x: 135, y: 120 });
  });

  it('crops the sides on a wide screen', () => {
    const centre = coverPoint({ x: 0.5, y: 0.5 }, 1000, 600);
    expect(centre).toEqual({ x: 500, y: 300 });
    expect(coverPoint({ x: 0, y: 0.5 }, 1000, 600).x).toBeLessThan(500);
    expect(coverPoint({ x: 0, y: 0 }, 1000, 600).y).toBeLessThan(0);
  });
});

describe('lampRadius', () => {
  it('scales with the shown clip', () => {
    expect(lampRadius(NIGHT_DRIVE.width * 2, NIGHT_DRIVE.height * 2)).toBeCloseTo(
      NIGHT_DRIVE.lampRadius * NIGHT_DRIVE.width * 2,
    );
  });
});
