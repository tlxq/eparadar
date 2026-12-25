import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Modal,
  Pressable,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Overlay, Radius, Spacing } from '@/constants/theme';
import { useMotion } from '@/hooks/use-motion';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

const CLOSE_DRAG_RATIO = 0.3;
const FLICK_VELOCITY = 800;

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  onClosed?: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

function SheetBody({ visible, onClose, onClosed, style, children }: SheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const motion = useMotion();
  const { height: windowHeight } = useWindowDimensions();
  const offset = useSharedValue(windowHeight);
  const panelHeight = useSharedValue(windowHeight);
  const fade = useSharedValue(motion.reduced ? 0 : 1);
  const open = useSharedValue(visible ? 1 : 0);
  const visibleRef = useRef(visible);
  const [released, setReleased] = useState(0);

  function closed() {
    if (!visibleRef.current) onClosed?.();
  }

  function swipeClose() {
    onClose();
    setReleased((count) => count + 1);
  }

  const animate = useEffectEvent((show: boolean) => {
    if (show) {
      if (motion.reduced) {
        offset.set(0);
        fade.set(withTiming(1, motion.timing('fast')));
      } else {
        fade.set(1);
        offset.set(withSpring(0, motion.spring));
      }
      return;
    }
    const finish = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(closed);
    };
    if (motion.reduced) {
      fade.set(withTiming(0, motion.timing('fast'), finish));
    } else {
      offset.set(withTiming(panelHeight.get(), motion.exit('base'), finish));
    }
  });

  const settle = useEffectEvent(() => {
    if (visible) offset.set(withSpring(0, motion.spring));
  });

  useLayoutEffect(() => {
    visibleRef.current = visible;
  }, [visible]);

  useEffect(() => {
    open.set(visible ? 1 : 0);
    animate(visible);
  }, [visible, open]);

  useEffect(() => {
    if (released > 0) settle();
  }, [released]);

  const drag = Gesture.Pan()
    .enabled(visible)
    .onUpdate((event) => {
      if (open.get() === 0) return;
      offset.set(Math.max(0, event.translationY));
    })
    .onEnd((event, success) => {
      if (open.get() === 0 || !success) return;
      const far = event.translationY > panelHeight.get() * CLOSE_DRAG_RATIO;
      if (far || event.velocityY > FLICK_VELOCITY) {
        scheduleOnRN(swipeClose);
      } else {
        offset.set(withSpring(0, motion.spring));
      }
    })
    .onFinalize((_event, success) => {
      if (open.get() === 1 && !success) offset.set(withSpring(0, motion.spring));
    });

  const backdropStyle = useAnimatedStyle(() => ({
    opacity:
      fade.get() * interpolate(offset.get(), [0, panelHeight.get()], [1, 0], Extrapolation.CLAMP),
  }));
  const panelStyle = useAnimatedStyle(() => ({
    opacity: fade.get(),
    transform: [{ translateY: offset.get() }],
  }));

  function onPanelLayout(event: LayoutChangeEvent) {
    panelHeight.set(event.nativeEvent.layout.height);
  }

  const touch = visible ? 'auto' : 'none';

  return (
    <GestureHandlerRootView style={styles.root}>
      <Pressable
        accessible={false}
        importantForAccessibility="no"
        testID="sheet-backdrop"
        pointerEvents={touch}
        style={styles.backdrop}
        onPress={onClose}
      >
        <Animated.View style={[styles.backdrop, styles.scrim, backdropStyle]} />
      </Pressable>
      <Animated.View
        accessibilityViewIsModal
        testID="sheet-panel"
        pointerEvents={touch}
        onLayout={onPanelLayout}
        style={[
          styles.panel,
          style,
          {
            backgroundColor: theme.backgroundElement,
            paddingBottom: Math.max(insets.bottom, Spacing.three) + Spacing.two,
          },
          panelStyle,
        ]}
      >
        <GestureDetector gesture={drag}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            testID="sheet-handle"
            style={styles.dragZone}
            onPress={onClose}
          >
            <View style={[styles.handle, { backgroundColor: theme.backgroundSelected }]} />
          </Pressable>
        </GestureDetector>
        {children}
      </Animated.View>
    </GestureHandlerRootView>
  );
}

export function Sheet({ visible, onClose, onClosed, style, children }: SheetProps) {
  const [mounted, setMounted] = useState(visible);
  const [lastChildren, setLastChildren] = useState(children);
  const pendingClosed = useRef(false);

  if (visible && !mounted) setMounted(true);
  if (visible && children !== lastChildren) setLastChildren(children);

  function requestClose() {
    if (visible) onClose();
  }

  function handleClosed() {
    pendingClosed.current = true;
    setMounted(false);
  }

  function announceClosed() {
    if (!pendingClosed.current || visible) return;
    pendingClosed.current = false;
    onClosed?.();
  }

  useEffect(() => {
    if (visible) pendingClosed.current = false;
  }, [visible]);

  useEffect(() => {
    if (!mounted && Platform.OS !== 'ios') announceClosed();
  });

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      onRequestClose={requestClose}
      onDismiss={announceClosed}
    >
      <SheetBody visible={visible} onClose={requestClose} onClosed={handleClosed} style={style}>
        {visible ? children : lastChildren}
      </SheetBody>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: StyleSheet.absoluteFill,
  scrim: { backgroundColor: Overlay.scrim },
  panel: {
    marginTop: 'auto',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.three,
    gap: Spacing.one,
  },
  dragZone: {
    alignSelf: 'stretch',
    alignItems: 'center',
    minHeight: Spacing.fiveHalf,
    paddingTop: Spacing.two,
    marginBottom: -Spacing.one,
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: Radius.grabber,
  },
});
