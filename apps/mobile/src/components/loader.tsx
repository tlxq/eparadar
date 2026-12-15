import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import { useEffect, useId } from 'react';

import { LgfSign, LgfSilhouette, LgfSweep } from '@eparadar/theme/sign';

import { t } from '@/i18n';
import { useMotion } from '@/hooks/use-motion';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

type LoaderProps = {
  size?: number;
  color?: string;
  label?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

function Sweep({ id }: { id: string }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: LgfSweep.durationMs, easing: Easing.bezierFn(...LgfSweep.easing) }),
      -1,
      false,
    );
  }, [progress]);

  const animatedProps = useAnimatedProps(() => ({
    x: LgfSweep.from + progress.value * LgfSweep.distance,
  }));

  return (
    <G clipPath={`url(#${id}-clip)`}>
      <AnimatedRect
        y={0}
        width={LgfSweep.width}
        height={100}
        fill={`url(#${id}-glint)`}
        transform={`skewX(${LgfSweep.skew})`}
        animatedProps={animatedProps}
      />
    </G>
  );
}

export function Loader({ size = 20, color, label, style, testID }: LoaderProps) {
  const { reduced: reducedMotion } = useMotion();
  const id = `lgf${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? t('words.loading')}
      style={[styles.box, { width: size, height: size }, style]}
      testID={testID}
    >
      <Svg width={size} height={size} viewBox={LgfSign.viewBox}>
        {color ? (
          <Path d={LgfSilhouette} fill={color} fillRule="evenodd" />
        ) : (
          <>
            <Defs>
              <ClipPath id={`${id}-clip`}>
                <Polygon points={LgfSign.triangle} />
              </ClipPath>
              <LinearGradient id={`${id}-glint`} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={LgfSign.glint} stopOpacity={0} />
                <Stop offset="0.5" stopColor={LgfSign.glint} stopOpacity={0.75} />
                <Stop offset="1" stopColor={LgfSign.glint} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Polygon points={LgfSign.hexagon} fill={LgfSign.red} />
            <Polygon points={LgfSign.triangle} fill={LgfSign.orange} />
            {reducedMotion ? null : <Sweep id={id} />}
          </>
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
});
