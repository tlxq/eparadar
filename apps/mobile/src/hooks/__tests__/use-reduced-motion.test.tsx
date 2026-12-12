import { describe, expect, it, jest } from '@jest/globals';
import { renderHook, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { useReducedMotion } from '../use-reduced-motion';

describe('reduced motion', () => {
  it('holds motion back until the phone says it is allowed', async () => {
    let answer: (value: boolean) => void = () => {};
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockImplementation(() => new Promise<boolean>((resolve) => (answer = resolve)));
    const seen: boolean[] = [];
    const { result } = await renderHook(() => {
      const reduced = useReducedMotion();
      seen.push(reduced);
      return reduced;
    });
    expect(seen.every(Boolean)).toBe(true);
    answer(false);
    await waitFor(() => expect(result.current).toBe(false));
  });
});
