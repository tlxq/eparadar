import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useEffect } from 'react';

import { t } from '@/i18n';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/hooks/use-theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const CYCLE_MS = 1200;
const DRAW = 0.2;
const FADE_FROM = 0.78;
const STROKE_WIDTH = 17;

const STROKES = [
  { d: 'M57.6 24L80.4 63', length: 45.2 },
  { d: 'M72.8 76L27.2 76', length: 45.6 },
  { d: 'M19.6 63L42.4 24', length: 45.2 },
] as const;

type LoaderProps = {
  size?: number;
  color?: string;
  label?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

type StrokeProps = {
  d: string;
  length: number;
  index: number;
  color: string;
  progress: SharedValue<number>;
  still: boolean;
};

function Stroke({ d, length, index, color, progress, still }: StrokeProps) {
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: still
      ? 0
      : interpolate(progress.value, [index * DRAW, (index + 1) * DRAW], [length, 0], {
          extrapolateLeft: Extrapolation.CLAMP,
          extrapolateRight: Extrapolation.CLAMP,
        }),
  }));

  return (
    <AnimatedPath
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={STROKE_WIDTH}
      strokeLinecap="round"
      strokeDasharray={[length, length + STROKE_WIDTH * 2]}
      animatedProps={animatedProps}
    />
  );
}

export function Loader({ size = 20, color, label, style, testID }: LoaderProps) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const stroke = color ?? theme.brandOnSurface;

  useEffect(() => {
    if (reducedMotion) {
      progress.value = 0;
      return;
    }
    progress.value = withRepeat(
      withTiming(1, { duration: CYCLE_MS, easing: Easing.linear }),
      -1,
      false,
    );
  }, [progress, reducedMotion]);

  const fade = useAnimatedStyle(() => ({
    opacity: reducedMotion
      ? 1
      : interpolate(progress.value, [FADE_FROM, 1], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? t('words.loading')}
      style={[styles.box, { width: size, height: size }, style]}
      testID={testID}
    >
      <Animated.View style={fade}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          {STROKES.map((item, index) => (
            <Stroke
              key={item.d}
              d={item.d}
              length={item.length}
              index={index}
              color={stroke}
              progress={progress}
              still={reducedMotion}
            />
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
});
