import type { ReactNode } from 'react';
import { router } from 'expo-router';

import { StyleSheet, View } from 'react-native';
import Animated, {
  type SharedValue,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
} from 'react-native-reanimated';

import { HeaderBar } from '@/components/header-bar';
import { ICON_BUTTON_SIZE, IconButton } from '@/components/icon-button';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Spacing, Typography } from '@/constants/theme';
import { useHeaderMeasure } from '@/hooks/use-collapsing-header';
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
};

const COMPACT_SCALE = Typography.subtitle.fontSize / Typography.title.fontSize;
const MIN_RANGE = Spacing.six;

export function ScreenHeaderSpacer({ title, hasActions }: { title: string; hasActions?: boolean }) {
  return (
    <View
      style={styles.tabHeader}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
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
}: {
  title: string;
  actions?: ReactNode;
  scrollY: SharedValue<number>;
}) {
  const theme = useTheme();
  const { reduced, timing } = useMotion();
  const fade = timing('fast');
  const { rowHeight, titleHeight, actionsHeight, measure } = useHeaderMeasure();

  const compactRow = useDerivedValue(() =>
    Math.max(titleHeight.value * COMPACT_SCALE, actionsHeight.value),
  );
  const target = useDerivedValue(() => {
    const y = Math.max(scrollY.value, 0);
    if (reduced) return y > MIN_RANGE ? 1 : 0;
    const distance = rowHeight.value - compactRow.value + Spacing.three - Spacing.one;
    return Math.min(y / Math.max(distance, MIN_RANGE), 1);
  }, [reduced]);
  const progress = useDerivedValue(
    () => (reduced ? withTiming(target.value, fade) : target.value),
    [reduced],
  );

  const containerStyle = useAnimatedStyle(() => ({
    paddingBottom: interpolate(progress.value, [0, 1], [Spacing.three, Spacing.one]),
  }));
  const rowStyle = useAnimatedStyle(() =>
    rowHeight.value === 0
      ? {}
      : { height: interpolate(progress.value, [0, 1], [rowHeight.value, compactRow.value]) },
  );
  const titleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(progress.value, [0, 1], [1, COMPACT_SCALE]) }],
  }));
  const fillStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, 1], [0, 1], 'clamp'),
  }));

  return (
    <Animated.View style={[styles.overlay, containerStyle]}>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.fill,
          { backgroundColor: theme.gradientTop, borderBottomColor: theme.separator },
          fillStyle,
        ]}
      />
      <Animated.View style={[styles.collapsingRow, rowStyle]}>
        <View style={styles.rowContent} onLayout={measure(rowHeight)}>
          <Animated.View style={[styles.tabTitle, styles.titleBox, titleStyle]}>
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
            <View style={styles.tabActions} onLayout={measure(actionsHeight)}>
              {actions}
            </View>
          ) : null}
        </View>
      </Animated.View>
    </Animated.View>
  );
}

export function ScreenHeader({ root, actions, scrollY, ...bar }: ScreenHeaderProps) {
  if (root && bar.title && scrollY) {
    return <CollapsingTabHeader title={bar.title} actions={actions} scrollY={scrollY} />;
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
  },
  fill: { borderBottomWidth: StyleSheet.hairlineWidth },
  collapsingRow: { justifyContent: 'center' },
  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  titleBox: { transformOrigin: 'left center' },
});
