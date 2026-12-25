import type { IconName } from '@eparadar/icons';
import { Icon } from '@/components/icon';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Loader } from '@/components/loader';
import { Pressed, Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost';
  tone?: 'brand' | 'success' | 'danger';
  size?: 'md' | 'sm';
  icon?: IconName;
  iconFilled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

export function Button({
  label,
  onPress,
  loading,
  disabled,
  variant = 'primary',
  tone = 'brand',
  size = 'md',
  icon,
  iconFilled,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const theme = useTheme();
  const solidColor =
    tone === 'success' ? theme.success : tone === 'danger' ? theme.danger : theme.brand;
  const onSurfaceColor =
    tone === 'success' ? theme.success : tone === 'danger' ? theme.danger : theme.brandOnSurface;
  const onSolidColor =
    tone === 'success' ? theme.onSuccess : tone === 'danger' ? theme.onDanger : theme.brandText;
  const contentColor = disabled
    ? theme.textSecondary
    : variant === 'primary'
      ? onSolidColor
      : onSurfaceColor;
  const backgroundColor =
    variant === 'ghost'
      ? 'transparent'
      : variant === 'secondary' || disabled
        ? theme.backgroundElement
        : solidColor;
  const small = size === 'sm';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      hitSlop={small ? 6 : 0}
      style={({ pressed }) => [
        styles.button,
        small ? styles.small : styles.medium,
        { backgroundColor },
        pressed && Pressed.control,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {loading ? (
        <Loader color={contentColor} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <Icon name={icon} size={small ? 16 : 20} filled={iconFilled} color={contentColor} />
          ) : null}
          <Text style={[styles.label, small && styles.smallLabel, { color: contentColor }]}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medium: {
    minHeight: 48,
    paddingHorizontal: Spacing.four,
  },
  small: {
    minHeight: 36,
    paddingHorizontal: Spacing.three,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  label: Typography.button,
  smallLabel: Typography.buttonSmall,
});
