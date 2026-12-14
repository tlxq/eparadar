import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ListRowProps = {
  title: string;
  subtitle?: string | null;
  leading?: ReactNode;
  trailing?: ReactNode;
  action?: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  emphasized?: boolean;
  subtitleColor?: ThemeColor;
  titleColor?: ThemeColor;
  extra?: ReactNode;
};

export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  action,
  onPress,
  onLongPress,
  accessibilityLabel,
  accessibilityHint,
  emphasized,
  subtitleColor,
  titleColor,
  extra,
}: ListRowProps) {
  const theme = useTheme();

  const content = (
    <>
      {leading}
      <View style={styles.text}>
        <ThemedText
          type="headline"
          themeColor={titleColor}
          numberOfLines={1}
          style={emphasized && styles.strongTitle}
        >
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText
            type={emphasized ? 'smallBold' : 'small'}
            themeColor={subtitleColor ?? (emphasized ? 'text' : 'textSecondary')}
            numberOfLines={1}
          >
            {subtitle}
          </ThemedText>
        ) : null}
        {extra}
      </View>
      {trailing}
    </>
  );

  if (!onPress) {
    return (
      <View style={styles.row}>
        {content}
        {action}
      </View>
    );
  }

  const pressable = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={onLongPress ? 350 : undefined}
      style={({ pressed }) => [
        styles.row,
        action ? styles.grow : null,
        pressed && { backgroundColor: theme.backgroundElement },
      ]}
    >
      {content}
    </Pressable>
  );

  if (!action) return pressable;

  return (
    <View style={styles.split}>
      {pressable}
      <View style={styles.action}>{action}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 64,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  text: { flex: 1, gap: Spacing.half },
  grow: { flex: 1 },
  split: { flexDirection: 'row', alignItems: 'center' },
  action: { paddingRight: Spacing.three },
  strongTitle: { fontFamily: Fonts.inter.extraBold },
});
