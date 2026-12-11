import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Pressed, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  leading?: ReactNode | ((selected: boolean, color: string) => ReactNode);
  trailing?: ReactNode;
  role?: 'button' | 'radio';
  accessibilityLabel?: string;
};

export function Chip({
  label,
  selected,
  onPress,
  leading,
  trailing,
  role = 'button',
  accessibilityLabel,
}: ChipProps) {
  const theme = useTheme();
  const textColor = selected ? theme.brandText : theme.text;

  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: selected ? theme.brand : theme.backgroundElement },
        pressed && Pressed.control,
      ]}
    >
      {typeof leading === 'function' ? leading(selected, textColor) : leading}
      <ThemedText type="smallBold" style={{ color: textColor }}>
        {label}
      </ThemedText>
      {trailing}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minHeight: 40,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
  },
});
