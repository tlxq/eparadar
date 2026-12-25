import { useMemo, useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';
import { Easing as WorkletEasing } from 'react-native-reanimated';
import { Duration, Easing, ReducedFade, Spring } from '@eparadar/theme/motion';

type Speed = keyof typeof Duration;
type Curve = readonly [number, number, number, number];

let reducedValue = true;
let stopWatching: (() => void) | null = null;
const listeners = new Set<() => void>();

function setReduced(next: boolean) {
  if (next === reducedValue) return;
  reducedValue = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    stopWatching = () => subscription.remove();
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced, () => {});
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopWatching?.();
      stopWatching = null;
    }
  };
}

function getReduced() {
  return reducedValue;
}

export function useMotion() {
  const reduced = useSyncExternalStore(subscribe, getReduced, getReduced);

  return useMemo(() => {
    const transition = (curve: Curve) => (speed: Speed) => {
      'worklet';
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
