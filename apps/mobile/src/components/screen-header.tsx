import { type ReactNode, useState } from 'react';
import { router } from 'expo-router';

import { StyleSheet, View } from 'react-native';
import Animated, {
  type SharedValue,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { HeaderBar } from '@/components/header-bar';
import { ICON_BUTTON_SIZE, IconButton } from '@/components/icon-button';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Spacing, Typography } from '@/constants/theme';
import { collapseProgress, useHeaderMeasure } from '@/hooks/use-collapsing-header';
import { useMotion } from '@/hooks/use-motion';
import { useTheme } from '@/hooks/use-theme';

type ScreenHeaderProps = {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  root?: boolean;
  titleVisible?: boolean;
  titleLeading?: ReactNode;
  onTitlePress?: () => void;
  titleHint?: string;
  scrollY?: SharedValue<number>;
  onHeight?: (height: number) => void;
};

const COMPACT_SCALE = Typography.subtitle.fontSize / Typography.title.fontSize;

export function ScreenHeaderSpacer({
  title,
  hasActions,
  height = 0,
}: {
  title: string;
  hasActions?: boolean;
  height?: number;
}) {
  if (height > 0) return <View style={{ height }} pointerEvents="none" aria-hidden />;
  return (
    <View style={styles.tabHeader} pointerEvents="none" aria-hidden>
      <ThemedText type="title" numberOfLines={1} style={[styles.tabTitle, styles.hidden]}>
        {title}
      </ThemedText>
      {hasActions ? <View style={styles.spacerAction} /> : null}
    </View>
  );
}

function CollapsingTabHeader({
  title,
  actions,
  scrollY,
  onHeight,
}: {
  title: string;
  actions?: ReactNode;
  scrollY: SharedValue<number>;
  onHeight?: (height: number) => void;
}) {
  const theme = useTheme();
  const { reduced, timing } = useMotion();
  const fade = timing('fast');
  const { overlayHeight, rowHeight, titleHeight, actionsHeight, measure } = useHeaderMeasure();

  const hasActions = Boolean(actions);
  const [compact, setCompact] = useState(false);

  const compactRow = useDerivedValue(
    () => Math.max(titleHeight.value * COMPACT_SCALE, hasActions ? actionsHeight.value : 0),
    [hasActions],
  );
  const distance = useDerivedValue(() =>
    Math.max(overlayHeight.value - (Spacing.two + compactRow.value + Spacing.one), 0),
  );
  const target = useDerivedValue(
    () => collapseProgress(scrollY.value, distance.value, reduced),
    [reduced],
  );
  const progress = useDerivedValue(
    () => (reduced ? withTiming(target.value, fade) : target.value),
    [reduced],
  );

  useAnimatedReaction(
    () => target.value >= 1,
    (now, before) => {
      if (now !== before) scheduleOnRN(setCompact, now);
    },
    [],
  );

  const overlayStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.max(-scrollY.value, 0) }],
  }));
  const fillStyle = useAnimatedStyle(
    () =>
      reduced
        ? { opacity: progress.value }
        : {
            opacity: interpolate(scrollY.value, [0, 1], [0, 1], 'clamp'),
            transform: [{ translateY: -progress.value * distance.value }],
          },
    [reduced],
  );
  const rowStyle = useAnimatedStyle(
    () =>
      reduced
        ? {}
        : {
            transform: [
              { translateY: (progress.value * (compactRow.value - rowHeight.value)) / 2 },
            ],
          },
    [reduced],
  );
  const titleStyle = useAnimatedStyle(
    () =>
      reduced
        ? {}
        : { transform: [{ scale: interpolate(progress.value, [0, 1], [1, COMPACT_SCALE]) }] },
    [reduced],
  );

  return (
    <Animated.View
      testID="screen-header"
      pointerEvents="box-none"
      style={[styles.overlay, overlayStyle]}
      onLayout={measure(overlayHeight, onHeight)}
    >
      <Animated.View
        testID="screen-header-fill"
        aria-hidden
        pointerEvents={compact ? 'auto' : 'none'}
        style={[
          StyleSheet.absoluteFill,
          styles.fill,
          { backgroundColor: theme.gradientTop, borderBottomColor: theme.separator },
          fillStyle,
        ]}
      />
      <Animated.View
        pointerEvents="box-none"
        style={[styles.rowContent, rowStyle]}
        onLayout={measure(rowHeight)}
      >
        <Animated.View pointerEvents="none" style={[styles.tabTitle, styles.titleBox, titleStyle]}>
          <ThemedText
            type="title"
            accessibilityRole="header"
            numberOfLines={1}
            onLayout={measure(titleHeight)}
          >
            {title}
          </ThemedText>
        </Animated.View>
        {actions ? (
          <View
            pointerEvents="box-none"
            style={[styles.tabActions, styles.rowActions]}
            onLayout={measure(actionsHeight)}
          >
            {actions}
          </View>
        ) : null}
      </Animated.View>
    </Animated.View>
  );
}

export function ScreenHeader({ root, actions, scrollY, onHeight, ...bar }: ScreenHeaderProps) {
  if (root && bar.title && scrollY) {
    return (
      <CollapsingTabHeader
        title={bar.title}
        actions={actions}
        scrollY={scrollY}
        onHeight={onHeight}
      />
    );
  }
  if (root && bar.title) {
    return (
      <View style={styles.tabHeader}>
        <ThemedText
          type="title"
          accessibilityRole="header"
          numberOfLines={1}
          style={styles.tabTitle}
        >
          {bar.title}
        </ThemedText>
        {actions ? <View style={styles.tabActions}>{actions}</View> : null}
      </View>
    );
  }
  return (
    <HeaderBar
      {...bar}
      left={
        root ? null : (
          <IconButton
            icon="caret-left"
            variant="plain"
            accessibilityLabel={t('common.back')}
            onPress={() => router.back()}
          />
        )
      }
      right={actions}
    />
  );
}

const styles = StyleSheet.create({
  tabHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
  },
  tabTitle: { flexShrink: 1 },
  tabActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  hidden: { opacity: 0 },
  spacerAction: { width: ICON_BUTTON_SIZE, height: ICON_BUTTON_SIZE },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
    overflow: 'hidden',
  },
  fill: { borderBottomWidth: StyleSheet.hairlineWidth },
  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowActions: { marginLeft: Spacing.three },
  titleBox: { transformOrigin: 'left center' },
});
