import { useEffect, useRef } from 'react';
import { useSegments } from 'expo-router';
import { Accelerometer } from 'expo-sensors';
import { Platform } from 'react-native';
import { captureScreen } from 'react-native-view-shot';

import { isShake, screenName, SHAKE_COOLDOWN_MS } from '@/features/problem-report/context';
import { tapHaptic } from '@/lib/haptics';
import { openProblemReport, useProblemReportStore, useShakeSetting } from '@/store/problem-report';

export function useShakeToReport() {
  const enabled = useShakeSetting((state) => state.enabled);
  const segments = useSegments();
  const name = screenName(segments);
  const screen = useRef(name);

  useEffect(() => {
    screen.current = name;
  }, [name]);

  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;
    let lastShake = 0;
    let capturing = false;
    Accelerometer.setUpdateInterval(100);
    const subscription = Accelerometer.addListener(({ x, y, z }) => {
      if (!isShake(x, y, z)) return;
      const now = Date.now();
      if (now - lastShake < SHAKE_COOLDOWN_MS) return;
      lastShake = now;
      if (capturing || useProblemReportStore.getState().draft) return;
      capturing = true;
      tapHaptic();
      const shakenOn = screen.current;
      captureScreen({ format: 'jpg', quality: 0.8 })
        .catch(() => null)
        .then((screenshotUri) => {
          capturing = false;
          if (useProblemReportStore.getState().draft) return;
          openProblemReport({ source: 'shake', screen: shakenOn, screenshotUri });
        });
    });
    return () => subscription.remove();
  }, [enabled]);
}
