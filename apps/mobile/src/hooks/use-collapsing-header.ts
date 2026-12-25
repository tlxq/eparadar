import { useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';

import { Spacing } from '@/constants/theme';

export const COLLAPSE_MIN_RANGE = Spacing.six;

export function collapseProgress(scrollY: number, distance: number, reduced: boolean) {
  'worklet';
  const y = Math.max(scrollY, 0);
  if (reduced) return y > COLLAPSE_MIN_RANGE ? 1 : 0;
  return Math.min(y / Math.max(distance, COLLAPSE_MIN_RANGE), 1);
}

export function useCollapsingHeader() {
  const scrollY = useSharedValue(0);
  const [height, setHeight] = useState(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });
  return { scrollY, onScroll, height, setHeight };
}

export function useHeaderMeasure() {
  const overlayHeight = useSharedValue(0);
  const rowHeight = useSharedValue(0);
  const titleHeight = useSharedValue(0);
  const actionsHeight = useSharedValue(0);
  function measure(target: typeof rowHeight, onHeight?: (height: number) => void) {
    return (event: LayoutChangeEvent) => {
      const height = event.nativeEvent.layout.height;
      target.value = height;
      onHeight?.(height);
    };
  }
  return { overlayHeight, rowHeight, titleHeight, actionsHeight, measure };
}
