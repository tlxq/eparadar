import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Pressed, Spacing } from '@/constants/theme';
import { useMotion } from '@/hooks/use-motion';

type HeaderBarProps = {
  title?: string;
  subtitle?: string;
  titleVisible?: boolean;
  titleLeading?: ReactNode;
  onTitlePress?: () => void;
  titleHint?: string;
  left?: ReactNode;
  right?: ReactNode;
};

export function HeaderBar({
  title,
  subtitle,
  titleVisible = true,
  titleLeading,
  onTitlePress,
  titleHint,
  left,
  right,
}: HeaderBarProps) {
  const { reduced, timing } = useMotion();
  const [opacity] = useState(() => new Animated.Value(titleVisible ? 1 : 0));

  useEffect(() => {
    if (reduced) {
      opacity.setValue(titleVisible ? 1 : 0);
      return;
    }
    Animated.timing(opacity, {
      toValue: titleVisible ? 1 : 0,
      ...timing('fast'),
      useNativeDriver: true,
    }).start();
  }, [titleVisible, reduced, opacity, timing]);

  const text = (
    <View style={styles.titleRow}>
      {titleLeading}
      <View style={styles.titleText}>
        <ThemedText type="headline" accessibilityRole="header" numberOfLines={1}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );

  return (
    <View style={styles.bar}>
      <View style={[styles.side, styles.start]}>{left}</View>
      {title ? (
        <Animated.View
          style={[styles.center, { opacity }]}
          pointerEvents={titleVisible ? 'auto' : 'none'}
          accessibilityElementsHidden={!titleVisible}
          importantForAccessibility={titleVisible ? 'auto' : 'no-hide-descendants'}
        >
          {onTitlePress ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
              accessibilityHint={titleHint}
              onPress={onTitlePress}
              style={({ pressed }) => pressed && Pressed.content}
            >
              {text}
            </Pressable>
          ) : (
            text
          )}
        </Animated.View>
      ) : null}
      <View style={[styles.side, styles.end]}>{right}</View>
    </View>
  );
}

const MIN_TAP = 48;

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 56,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  side: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: MIN_TAP,
  },
  start: { justifyContent: 'flex-start' },
  end: { justifyContent: 'flex-end' },
  center: { flexShrink: 1, maxWidth: '60%', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  titleText: { flexShrink: 1, alignItems: 'center' },
});
