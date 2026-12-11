import { describe, expect, it } from '@jest/globals';

import { coverPoint, headlightsAt, lampRadius, NIGHT_DRIVE } from '@/features/auth/night-drive';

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

  it('moves smoothly between tracked frames', () => {
    const [start] = headlightsAt(0);
    const [middle] = headlightsAt(NIGHT_DRIVE.step / 2);
    const [next] = headlightsAt(NIGHT_DRIVE.step);
    expect(middle.x).toBeCloseTo((start.x + next.x) / 2);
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
