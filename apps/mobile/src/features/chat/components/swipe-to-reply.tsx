import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/icon';
import { Spacing } from '@/constants/theme';
import { REPLY_THRESHOLD, swipePull } from '@/features/chat/reply';
import { useMotion } from '@/hooks/use-motion';
import { useTheme } from '@/hooks/use-theme';
import { haptic } from '@/lib/haptics';

const ACTIVATE_X = 12;
const FAIL_Y = 10;
const HINT_SIZE = 24;
const EDGE_GUARD = 28;

export function SwipeToReply({
  children,
  onReply,
  enabled = true,
}: {
  children: ReactNode;
  onReply: () => void;
  enabled?: boolean;
}) {
  const theme = useTheme();
  const { reduced, spring } = useMotion();
  const pulled = useSharedValue(0);
  const armed = useSharedValue(false);

  const pan = Gesture.Pan()
    .enabled(enabled)
    .hitSlop({ right: -EDGE_GUARD })
    .activeOffsetX(-ACTIVATE_X)
    .failOffsetX(ACTIVATE_X)
    .failOffsetY([-FAIL_Y, FAIL_Y])
    .onUpdate((event) => {
      const pull = swipePull(event.translationX);
      pulled.value = pull.offset;
      if (pull.armed !== armed.value) {
        armed.value = pull.armed;
        if (pull.armed) scheduleOnRN(haptic, 'replyReady');
      }
    })
    .onEnd((_event, success) => {
      if (success && armed.value) scheduleOnRN(onReply);
    })
    .onFinalize(() => {
      armed.value = false;
      pulled.value = reduced ? 0 : withSpring(0, spring);
    });

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: reduced ? 0 : pulled.value }],
  }));
  const hintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(-pulled.value, [0, REPLY_THRESHOLD], [0, 1], Extrapolation.CLAMP),
    transform: [
      {
        scale: reduced
          ? 1
          : interpolate(-pulled.value, [0, REPLY_THRESHOLD], [0.6, 1], Extrapolation.CLAMP),
      },
    ],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View>
        <Animated.View testID="swipe-hint" style={[styles.hint, hintStyle]} pointerEvents="none">
          <Icon name="arrow-bend-up-left" size={HINT_SIZE} color={theme.textSecondary} />
        </Animated.View>
        <Animated.View testID="swipe-row" style={rowStyle}>
          {children}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  hint: {
    position: 'absolute',
    right: Spacing.one,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
});
