import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  AccessibilityInfo,
  Modal,
  StyleSheet,
  useWindowDimensions,
  View,
  type AccessibilityActionEvent,
  type HostInstance,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { PhotoOrigin, ViewerPhoto, ViewerState } from '@/components/image-viewer-types';
import { t } from '@/i18n';
import { IconButton } from '@/components/icon-button';
import { Photo } from '@/components/photo';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useMotion } from '@/hooks/use-motion';
import { useTheme } from '@/hooks/use-theme';

const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;
const CLOSE_DRAG = 120;
const CLOSE_FLICK = 900;
const PAGE_DRAG = 80;
const CLOSE_BUTTON = 48;
const MEASURE_WAIT_MS = 150;

export type { ViewerPhoto };

export function useImageViewer() {
  const [state, setState] = useState<ViewerState | null>(null);
  const latest = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopWaiting = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  useEffect(() => stopWaiting, [stopWaiting]);

  const show = useCallback(
    (photos: ViewerPhoto[], index: number, from?: RefObject<HostInstance | null>, radius = 0) => {
      const mine = ++latest.current;
      stopWaiting();
      const node = from?.current;
      if (!node) {
        setState({ photos, index, origin: null });
        return;
      }
      let opened = false;
      const openWith = (origin: PhotoOrigin | null) => {
        if (opened || latest.current !== mine) return;
        opened = true;
        stopWaiting();
        setState({ photos, index, origin });
      };
      timer.current = setTimeout(() => openWith(null), MEASURE_WAIT_MS);
      node.measureInWindow((x, y, width, height) => {
        openWith(width > 0 && height > 0 ? { x, y, width, height, radius } : null);
      });
    },
    [stopWaiting],
  );

  const close = useCallback(() => {
    latest.current++;
    stopWaiting();
    setState(null);
  }, [stopWaiting]);

  return { state, show, close };
}

function clamp(value: number, limit: number) {
  'worklet';
  return Math.min(limit, Math.max(-limit, value));
}

function Viewer({
  state,
  onClose,
  actions,
}: {
  state: ViewerState;
  onClose: () => void;
  actions?: (photo: ViewerPhoto, index: number) => ReactNode;
}) {
  const theme = useTheme();
  const motion = useMotion();
  const { width: W, height: H } = useWindowDimensions();
  const { photos, origin } = state;
  const [index, setIndex] = useState(Math.min(state.index, photos.length - 1));
  const photo = photos[index];
  const grows = !!origin && !motion.reduced;

  const open = useSharedValue(0);
  const aspect = useSharedValue(origin ? origin.width / origin.height : W / H);
  const atStart = useSharedValue(1);
  const closing = useSharedValue(0);
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);
  const multi = useSharedValue(0);

  useEffect(() => {
    open.set(withTiming(1, motion.enter('slow')));
  }, [open, motion]);

  function goTo(next: number) {
    if (next < 0 || next >= photos.length) return;
    setIndex(next);
    AccessibilityInfo.announceForAccessibility(counterText(next));
    atStart.set(next === state.index ? 1 : 0);
    aspect.set(W / H);
    scale.set(1);
    savedScale.set(1);
    x.set(0);
    y.set(0);
    savedX.set(0);
    savedY.set(0);
    multi.set(0);
  }

  function counterText(at: number) {
    return t('imageViewer.counter', { index: at + 1, count: photos.length });
  }

  function onAccessibilityAction(event: AccessibilityActionEvent) {
    if (event.nativeEvent.actionName === 'next') goTo(index + 1);
    if (event.nativeEvent.actionName === 'previous') goTo(index - 1);
  }

  function requestClose() {
    if (closing.get() === 1) return;
    closing.set(1);
    scale.set(withTiming(1, motion.exit('base')));
    x.set(withTiming(0, motion.exit('base')));
    y.set(withTiming(0, motion.exit('base')));
    open.set(
      withTiming(0, motion.exit('base'), (finished) => {
        if (finished) scheduleOnRN(onClose);
      }),
    );
  }

  const pinch = Gesture.Pinch()
    .onBegin(() => {
      multi.set(1);
    })
    .onUpdate((e) => {
      scale.set(Math.min(MAX_SCALE, Math.max(0.8, savedScale.get() * e.scale)));
    })
    .onEnd(() => {
      if (scale.get() <= 1) {
        scale.set(withSpring(1, motion.spring));
        x.set(withSpring(0, motion.spring));
        y.set(withSpring(0, motion.spring));
        savedScale.set(1);
        savedX.set(0);
        savedY.set(0);
      } else {
        savedScale.set(scale.get());
      }
    });

  const pan = Gesture.Pan()
    .averageTouches(true)
    .onBegin(() => {
      multi.set(0);
    })
    .onUpdate((e) => {
      if (e.numberOfPointers > 1) multi.set(1);
      if (multi.get() === 1 && scale.get() <= 1) return;
      x.set(savedX.get() + e.translationX);
      y.set(savedY.get() + e.translationY);
    })
    .onEnd((e) => {
      const zoomed = multi.get() === 1 ? scale.get() > 1 : savedScale.get() > 1;
      if (!zoomed) {
        const vertical = Math.abs(e.translationY) > Math.abs(e.translationX);
        if (multi.get() === 1) {
          x.set(withSpring(0, motion.spring));
          y.set(withSpring(0, motion.spring));
          return;
        }
        if (vertical && (e.translationY > CLOSE_DRAG || Math.abs(e.velocityY) > CLOSE_FLICK)) {
          scheduleOnRN(requestClose);
          return;
        }
        if (!vertical && photos.length > 1 && Math.abs(e.translationX) > PAGE_DRAG) {
          scheduleOnRN(goTo, index + (e.translationX < 0 ? 1 : -1));
          return;
        }
        x.set(withSpring(0, motion.spring));
        y.set(withSpring(0, motion.spring));
        return;
      }
      const fitW = aspect.get() >= W / H ? W : H * aspect.get();
      const fitH = aspect.get() >= W / H ? W / aspect.get() : H;
      const limitX = Math.max(0, (fitW * scale.get() - W) / 2);
      const limitY = Math.max(0, (fitH * scale.get() - H) / 2);
      x.set(withSpring(clamp(x.get(), limitX), motion.spring));
      y.set(withSpring(clamp(y.get(), limitY), motion.spring));
      savedX.set(clamp(x.get(), limitX));
      savedY.set(clamp(y.get(), limitY));
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((e) => {
      if (savedScale.get() > 1) {
        scale.set(withTiming(1, motion.timing('base')));
        x.set(withTiming(0, motion.timing('base')));
        y.set(withTiming(0, motion.timing('base')));
        savedScale.set(1);
        savedX.set(0);
        savedY.set(0);
        return;
      }
      const shiftX = -(e.x - W / 2) * (DOUBLE_TAP_SCALE - 1);
      const shiftY = -(e.y - H / 2) * (DOUBLE_TAP_SCALE - 1);
      scale.set(withTiming(DOUBLE_TAP_SCALE, motion.timing('base')));
      x.set(withTiming(shiftX, motion.timing('base')));
      y.set(withTiming(shiftY, motion.timing('base')));
      savedScale.set(DOUBLE_TAP_SCALE);
      savedX.set(shiftX);
      savedY.set(shiftY);
    });

  const frameStyle = useAnimatedStyle(() => {
    const ratio = aspect.get();
    const fitW = ratio >= W / H ? W : H * ratio;
    const fitH = ratio >= W / H ? W / ratio : H;
    const fitX = (W - fitW) / 2;
    const fitY = (H - fitH) / 2;
    const travels = grows && atStart.get() === 1;
    const p = travels ? open.get() : 1;
    const from = origin ?? { x: fitX, y: fitY, width: fitW, height: fitH, radius: 0 };
    return {
      left: from.x + (fitX - from.x) * p,
      top: from.y + (fitY - from.y) * p,
      width: from.width + (fitW - from.width) * p,
      height: from.height + (fitH - from.height) * p,
      borderRadius: from.radius * (1 - p),
      opacity: travels ? 1 : open.get(),
      transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
    };
  });

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: open.get() * interpolate(Math.abs(y.get()), [0, H / 3], [1, 0.3], Extrapolation.CLAMP),
  }));

  const chromeStyle = useAnimatedStyle(() => ({
    opacity: open.get() * interpolate(Math.abs(y.get()), [0, 80], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={requestClose}
    >
      <GestureHandlerRootView style={styles.root} accessibilityViewIsModal>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim }, backdropStyle]}
        />
        <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, doubleTap)}>
          <View style={StyleSheet.absoluteFill}>
            <Animated.View
              key={photo.id}
              accessible
              accessibilityRole="image"
              accessibilityLabel={
                photos.length > 1
                  ? t('imageViewer.labelWithCounter', {
                      label: photo.label,
                      index: index + 1,
                      count: photos.length,
                    })
                  : photo.label
              }
              accessibilityActions={
                photos.length > 1
                  ? [
                      { name: 'next', label: t('imageViewer.next') },
                      { name: 'previous', label: t('imageViewer.previous') },
                    ]
                  : undefined
              }
              onAccessibilityAction={onAccessibilityAction}
              style={[styles.frame, frameStyle]}
            >
              <Photo
                url={photo.url}
                cacheKey={photo.cacheKey}
                memoryOnly={photo.memoryOnly}
                style={StyleSheet.absoluteFill}
                onLoad={(event) => {
                  const { width, height } = event.source;
                  if (width > 0 && height > 0)
                    aspect.set(withTiming(width / height, motion.timing('fast')));
                }}
              />
            </Animated.View>
          </View>
        </GestureDetector>
        <Animated.View style={[styles.chrome, chromeStyle]} pointerEvents="box-none">
          <SafeAreaView edges={['top']} pointerEvents="box-none">
            <View style={styles.bar} pointerEvents="box-none">
              <IconButton
                icon="x"
                size={CLOSE_BUTTON}
                accessibilityLabel={t('common.close')}
                onPress={requestClose}
              />
              {photos.length > 1 ? (
                <View style={[styles.counter, { backgroundColor: theme.scrimSurface }]}>
                  <ThemedText type="smallBold" style={{ color: theme.onScrim }}>
                    {counterText(index)}
                  </ThemedText>
                </View>
              ) : null}
              <View style={styles.actions}>{actions?.(photo, index)}</View>
            </View>
          </SafeAreaView>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

export function ImageViewer({
  state,
  onClose,
  actions,
}: {
  state: ViewerState | null;
  onClose: () => void;
  actions?: (photo: ViewerPhoto, index: number) => ReactNode;
}) {
  if (!state || state.photos.length === 0) return null;
  return <Viewer state={state} onClose={onClose} actions={actions} />;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  frame: { position: 'absolute', overflow: 'hidden' },
  chrome: { position: 'absolute', top: 0, left: 0, right: 0 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
  },
  counter: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minWidth: CLOSE_BUTTON,
    justifyContent: 'flex-end',
  },
});
