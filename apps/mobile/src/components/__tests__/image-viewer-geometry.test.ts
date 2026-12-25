import { describe, expect, it } from '@jest/globals';
import { isWorkletFunction } from 'react-native-reanimated';

import { clamp, covering, edges, fitted, zoomAround } from '@/components/image-viewer-geometry';

const screen = { width: 400, height: 800 };

describe('image viewer geometry', () => {
  it('fits a wide photo to the width and a tall one to the height', () => {
    expect(fitted(2, screen)).toEqual({ width: 400, height: 200 });
    expect(fitted(0.25, screen)).toEqual({ width: 200, height: 800 });
  });

  it('lets a zoomed photo move no further than its own edges', () => {
    expect(edges(2, screen, 1)).toEqual({ x: 0, y: 0 });
    expect(edges(2, screen, 2.5)).toEqual({ x: 300, y: 0 });
    expect(edges(2, screen, 5)).toEqual({ x: 800, y: 100 });
    expect(clamp(-500, 300)).toBe(-300);
  });

  it('keeps the spot under the fingers in place while zooming', () => {
    const finger = 120;
    const before = 30;
    const after = zoomAround(before, finger, 2);
    expect((finger - after) / 2).toBe(finger - before);
  });

  it('fills the place it grows from without empty edges', () => {
    const photo = fitted(2, screen);
    expect(covering({ width: 100, height: 100 }, photo)).toBe(0.5);
    expect(covering(photo, photo)).toBe(1);
  });

  it('runs on the animation thread', () => {
    for (const fn of [clamp, covering, edges, fitted, zoomAround])
      expect(isWorkletFunction(fn)).toBe(true);
  });
});
