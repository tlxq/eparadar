import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon, type IconSize } from '@/components/icon';
import { useMotion } from '@/hooks/use-motion';

type GhostToggleIconProps = {
  size: IconSize;
  color: string;
  on: boolean;
};

export function GhostToggleIcon({ size, color, on }: GhostToggleIconProps) {
  const motion = useMotion();
  const progress = useSharedValue(on ? 1 : 0);

  useEffect(() => {
    const target = on ? 1 : 0;
    progress.value = motion.reduced ? target : withTiming(target, motion.timing('fast'));
  }, [on, motion, progress]);

  const filledStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const outlineStyle = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));

  return (
    <View style={{ width: size, height: size }} testID={on ? 'ghost-icon-on' : 'ghost-icon-off'}>
      <Animated.View style={[StyleSheet.absoluteFill, outlineStyle]}>
        <Icon name="ghost" size={size} color={color} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, filledStyle]}>
        <Icon name="ghost" size={size} color={color} filled />
      </Animated.View>
    </View>
  );
}
