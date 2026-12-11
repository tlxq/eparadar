import { NightColors } from '@eparadar/theme/colors';
import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import {
  type Ref,
  type RefObject,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Animated, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { coverPoint, headlightsAt, lampRadius, type Point } from '@/features/auth/night-drive';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

const VIDEO = require('@/assets/video/night-drive.mp4');
export const NIGHT_POSTER = require('@/assets/video/night-drive.jpg');

const FLASH_IN = 80;
const FLASH_OUT = 220;
const GLOW_SIZE = 3;

export type NightBackdropHandle = { flash: () => void };

type NightBackdropProps = {
  ref?: Ref<NightBackdropHandle>;
  style?: StyleProp<ViewStyle>;
};

type Clock = RefObject<(() => number) | null>;

function NightVideo({ clockRef }: { clockRef: Clock }) {
  const focused = useIsFocused();
  const [ready, setReady] = useState(false);
  const player = useVideoPlayer(VIDEO, (created) => {
    created.loop = true;
    created.muted = true;
    created.audioMixingMode = 'mixWithOthers';
  });

  useEffect(() => {
    if (focused) player.play();
    else player.pause();
  }, [focused, player]);

  useEffect(() => {
    clockRef.current = () => player.currentTime;
    return () => {
      clockRef.current = null;
    };
  }, [clockRef, player]);

  return (
    <VideoView
      player={player}
      contentFit="cover"
      nativeControls={false}
      onFirstFrameRender={() => setReady(true)}
      style={[StyleSheet.absoluteFill, { opacity: ready ? 1 : 0 }]}
    />
  );
}

export function NightBackdrop({ ref, style }: NightBackdropProps) {
  const reduced = useReducedMotion();
  const clockRef: Clock = useRef(null);
  const gradientId = useId();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [lamps, setLamps] = useState<Point[]>(() => headlightsAt(0));
  const [glow] = useState(() => new Animated.Value(0));

  useImperativeHandle(
    ref,
    () => ({
      flash() {
        if (reduced) return;
        setLamps(headlightsAt(clockRef.current?.() ?? 0));
        glow.stopAnimation();
        Animated.sequence([
          Animated.timing(glow, { toValue: 1, duration: FLASH_IN, useNativeDriver: true }),
          Animated.timing(glow, { toValue: 0, duration: FLASH_OUT, useNativeDriver: true }),
        ]).start();
      },
    }),
    [reduced, glow],
  );

  const radius = lampRadius(size.width, size.height) * GLOW_SIZE;

  return (
    <View
      pointerEvents="none"
      style={[styles.fill, style]}
      onLayout={(event) => setSize(event.nativeEvent.layout)}
    >
      <Image source={NIGHT_POSTER} contentFit="cover" style={StyleSheet.absoluteFill} />
      {reduced ? null : <NightVideo clockRef={clockRef} />}
      <Animated.View testID="night-flash" style={[StyleSheet.absoluteFill, { opacity: glow }]}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: NightColors.warm }]} />
        {size.width > 0 ? (
          <Svg width={size.width} height={size.height}>
            <Defs>
              <RadialGradient id={gradientId}>
                <Stop offset="0" stopColor={NightColors.lampCore} stopOpacity={0.95} />
                <Stop offset="0.35" stopColor={NightColors.lampEdge} stopOpacity={0.5} />
                <Stop offset="1" stopColor={NightColors.lampEdge} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            {lamps.map((lamp, index) => {
              const centre = coverPoint(lamp, size.width, size.height);
              return (
                <Circle
                  key={index}
                  cx={centre.x}
                  cy={centre.y}
                  r={radius}
                  fill={`url(#${gradientId})`}
                />
              );
            })}
          </Svg>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { overflow: 'hidden', backgroundColor: NightColors.shadeBottom },
});
