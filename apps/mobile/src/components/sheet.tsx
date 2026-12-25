import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  Modal,
  Pressable,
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
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

type SheetBodyProps = SheetProps & {
  onClosed: () => void;
};

function SheetBody({ visible, onClose, onClosed, style, children }: SheetBodyProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const motion = useMotion();
  const { height: windowHeight } = useWindowDimensions();
  const offset = useSharedValue(windowHeight);
  const panelHeight = useSharedValue(windowHeight);
  const fade = useSharedValue(motion.reduced ? 0 : 1);

  useEffect(() => {
    if (visible) {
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
      if (finished) scheduleOnRN(onClosed);
    };
    if (motion.reduced) {
      fade.set(withTiming(0, motion.timing('fast'), finish));
    } else {
      offset.set(withTiming(panelHeight.get(), motion.exit('base'), finish));
    }
  }, [visible, motion, offset, fade, panelHeight, onClosed]);

  const drag = Gesture.Pan()
    .onUpdate((event) => {
      offset.set(Math.max(0, event.translationY));
    })
    .onEnd((event) => {
      const far = event.translationY > panelHeight.get() * CLOSE_DRAG_RATIO;
      if (far || event.velocityY > FLICK_VELOCITY) {
        scheduleOnRN(onClose);
      } else {
        offset.set(withSpring(0, motion.spring));
      }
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

  return (
    <GestureHandlerRootView style={styles.root}>
      <Pressable
        accessible={false}
        importantForAccessibility="no"
        testID="sheet-backdrop"
        style={styles.backdrop}
        onPress={onClose}
      >
        <Animated.View style={[styles.backdrop, styles.scrim, backdropStyle]} />
      </Pressable>
      <Animated.View
        accessibilityViewIsModal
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

export function Sheet({ visible, onClose, style, children }: SheetProps) {
  const [mounted, setMounted] = useState(visible);
  const [lastChildren, setLastChildren] = useState(children);

  const handleClosed = useCallback(() => setMounted(false), []);

  if (visible && !mounted) setMounted(true);

  if (visible && children !== lastChildren) setLastChildren(children);

  function requestClose() {
    if (visible) onClose();
  }

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={requestClose}>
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
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two,
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: Radius.grabber,
  },
});
