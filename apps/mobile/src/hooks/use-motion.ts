import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { Easing as WorkletEasing } from 'react-native-reanimated';
import { Duration, Easing, ReducedFade, Spring } from '@eparadar/theme/motion';

type Speed = keyof typeof Duration;
type Curve = readonly [number, number, number, number];

export function useMotion() {
  const [reduced, setReduced] = useState(true);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReduced(value);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return useMemo(() => {
    const transition = (curve: Curve) => (speed: Speed) => {
      const [x1, y1, x2, y2] = reduced ? ReducedFade.easing : curve;
      return {
        duration: reduced ? ReducedFade.duration : Duration[speed],
        easing: WorkletEasing.bezierFn(x1, y1, x2, y2),
      };
    };
    return {
      reduced,
      timing: transition(Easing.standard),
      enter: transition(Easing.enter),
      exit: transition(Easing.exit),
      spring: Spring,
    };
  }, [reduced]);
}
