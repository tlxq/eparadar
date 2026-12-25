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
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { SafeAreaView } from 'react-native-safe-area-context';

import { clamp, covering, edges, fitted, zoomAround } from '@/components/image-viewer-geometry';
import type { PhotoOrigin, ViewerPhoto, ViewerState } from '@/components/image-viewer-types';
import { t } from '@/i18n';
import { IconButton } from '@/components/icon-button';
import { Photo } from '@/components/photo';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useMotion } from '@/hooks/use-motion';
import { useTheme } from '@/hooks/use-theme';

const MIN_SCALE = 0.8;
const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;
const CLOSE_DRAG = 120;
const CLOSE_FLICK = 900;
const PAGE_DRAG = 80;
const CLOSE_BUTTON = 48;
const MEASURE_WAIT_MS = 150;
const PHOTO_WAIT_MS = 150;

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
  const screen = { width: W, height: H };
  const { photos, origin } = state;
  const [index, setIndex] = useState(Math.min(state.index, photos.length - 1));
  const photo = photos[index];
  const grows = !!origin && !motion.reduced;

  const open = useSharedValue(0);
  const aspect = useSharedValue(origin ? origin.width / origin.height : W / H);
  const atStart = useSharedValue(1);
  const closing = useSharedValue(0);
  const scale = useSharedValue(1);
  const zoom = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const multi = useSharedValue(0);

  const [ready, setReady] = useState(!grows);

  useEffect(() => {
    if (ready) {
      open.set(withTiming(1, motion.enter('slow')));
      return;
    }
    const timer = setTimeout(() => setReady(true), PHOTO_WAIT_MS);
    return () => clearTimeout(timer);
  }, [open, motion, ready]);

  function goTo(next: number) {
    if (next < 0 || next >= photos.length) return;
    setIndex(next);
    AccessibilityInfo.announceForAccessibility(counterText(next));
    atStart.set(next === state.index ? 1 : 0);
    aspect.set(W / H);
    scale.set(1);
    zoom.set(1);
    x.set(0);
    y.set(0);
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

  function settle(at: number) {
    'worklet';
    const edge = edges(aspect.get(), screen, at);
    x.set(withSpring(clamp(x.get(), edge.x), motion.spring));
    y.set(withSpring(clamp(y.get(), edge.y), motion.spring));
  }

  const pinch = Gesture.Pinch()
    .onStart(() => {
      multi.set(1);
    })
    .onChange((e) => {
      const before = scale.get();
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, before * e.scaleChange));
      scale.set(next);
      x.set(zoomAround(x.get(), e.focalX - W / 2, next / before));
      y.set(zoomAround(y.get(), e.focalY - H / 2, next / before));
    })
    .onEnd(() => {
      const at = Math.max(1, scale.get());
      if (scale.get() < 1) scale.set(withSpring(1, motion.spring));
      zoom.set(at);
      settle(at);
    });

  const pan = Gesture.Pan()
    .averageTouches(true)
    .onBegin(() => {
      multi.set(0);
    })
    .onChange((e) => {
      if (e.numberOfPointers > 1) multi.set(1);
      if (multi.get() === 1 && scale.get() <= 1) return;
      x.set(x.get() + e.changeX);
      y.set(y.get() + e.changeY);
    })
    .onEnd((e) => {
      const at = multi.get() === 1 ? scale.get() : zoom.get();
      if (at > 1 || multi.get() === 1) {
        settle(at);
        return;
      }
      const vertical = Math.abs(e.translationY) > Math.abs(e.translationX);
      if (vertical && (e.translationY > CLOSE_DRAG || Math.abs(e.velocityY) > CLOSE_FLICK)) {
        scheduleOnRN(requestClose);
        return;
      }
      if (!vertical && photos.length > 1 && Math.abs(e.translationX) > PAGE_DRAG) {
        scheduleOnRN(goTo, index + (e.translationX < 0 ? 1 : -1));
        return;
      }
      settle(1);
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((e) => {
      const at = zoom.get() > 1 ? 1 : DOUBLE_TAP_SCALE;
      const edge = edges(aspect.get(), screen, at);
      zoom.set(at);
      scale.set(withTiming(at, motion.timing('base')));
      x.set(withTiming(clamp((W / 2 - e.x) * (at - 1), edge.x), motion.timing('base')));
      y.set(withTiming(clamp((H / 2 - e.y) * (at - 1), edge.y), motion.timing('base')));
    });

  const frame = useDerivedValue(() => {
    const fit = fitted(aspect.get(), screen);
    const travels = grows && atStart.get() === 1;
    const p = travels ? open.get() : 1;
    const end = { x: (W - fit.width) / 2, y: (H - fit.height) / 2, radius: 0, ...fit };
    const from = origin ?? end;
    return {
      x: from.x + (end.x - from.x) * p,
      y: from.y + (end.y - from.y) * p,
      width: from.width + (end.width - from.width) * p,
      height: from.height + (end.height - from.height) * p,
      radius: from.radius * (1 - p),
      opacity: travels ? 1 : open.get(),
    };
  });

  const frameStyle = useAnimatedStyle(() => ({
    left: frame.get().x,
    top: frame.get().y,
    width: frame.get().width,
    height: frame.get().height,
    borderRadius: frame.get().radius,
    opacity: frame.get().opacity,
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));

  const photoStyle = useAnimatedStyle(() => ({
    left: (frame.get().width - W) / 2,
    top: (frame.get().height - H) / 2,
    transform: [{ scale: covering(frame.get(), fitted(aspect.get(), screen)) }],
  }));

  const pulled = useDerivedValue(() =>
    scale.get() > 1 || multi.get() === 1 ? 0 : Math.abs(y.get()),
  );

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: open.get() * interpolate(pulled.get(), [0, H / 3], [1, 0.3], Extrapolation.CLAMP),
  }));

  const chromeStyle = useAnimatedStyle(() => ({
    opacity: open.get() * interpolate(pulled.get(), [0, 80], [1, 0], Extrapolation.CLAMP),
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
              <Animated.View style={[styles.photo, screen, photoStyle]}>
                <Photo
                  url={photo.url}
                  cacheKey={photo.cacheKey}
                  memoryOnly={photo.memoryOnly}
                  fade={!grows}
                  contentFit="contain"
                  allowDownscaling={false}
                  style={StyleSheet.absoluteFill}
                  onLoad={(event) => {
                    const { width, height } = event.source;
                    if (width > 0 && height > 0) aspect.set(width / height);
                    setReady(true);
                  }}
                />
              </Animated.View>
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
  photo: { position: 'absolute' },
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
