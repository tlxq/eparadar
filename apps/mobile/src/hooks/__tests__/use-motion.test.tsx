import { describe, expect, it, jest } from '@jest/globals';
import { renderHook, waitFor } from '@testing-library/react-native';
import { Duration, ReducedFade } from '@eparadar/theme/motion';
import { AccessibilityInfo } from 'react-native';
import { isWorkletFunction } from 'react-native-reanimated';

import { useMotion } from '../use-motion';

describe('useMotion', () => {
  it('holds motion back until the phone says it is allowed', async () => {
    let answer: (value: boolean) => void = () => {};
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockImplementation(() => new Promise<boolean>((resolve) => (answer = resolve)));
    const seen: boolean[] = [];
    const { result } = await renderHook(() => {
      const motion = useMotion();
      seen.push(motion.reduced);
      return motion;
    });
    expect(seen.every(Boolean)).toBe(true);
    expect(result.current.timing('slow').duration).toBe(ReducedFade.duration);
    answer(false);
    await waitFor(() => expect(result.current.reduced).toBe(false));
    expect(result.current.timing('slow').duration).toBe(Duration.slow);
    expect(result.current.spring.overshootClamping).toBe(true);
  });

  it('gives an easing that runs on the animation thread', async () => {
    const { result } = await renderHook(() => useMotion());
    const { easing } = result.current.timing('fast');
    expect(isWorkletFunction(easing)).toBe(true);
  });

  it('can be called from a gesture on the animation thread', async () => {
    const { result } = await renderHook(() => useMotion());
    expect(isWorkletFunction(result.current.timing)).toBe(true);
    expect(isWorkletFunction(result.current.enter)).toBe(true);
    expect(isWorkletFunction(result.current.exit)).toBe(true);
  });

  it('hands a later component the current value on its first render', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const first = await renderHook(() => useMotion());
    await waitFor(() => expect(first.result.current.reduced).toBe(false));
    const seen: boolean[] = [];
    await renderHook(() => {
      const motion = useMotion();
      seen.push(motion.reduced);
      return motion;
    });
    expect(seen[0]).toBe(false);
  });
});
