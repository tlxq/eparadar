import type { IconName } from '@eparadar/icons';
import { Icon, nearestIconSize } from '@/components/icon';
import { Pressable, StyleSheet } from 'react-native';

import { Pressed } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export const ICON_BUTTON_SIZE = 40;

type IconButtonProps = {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  variant?: 'surface' | 'brand' | 'plain';
  size?: number;
  disabled?: boolean;
  iconFilled?: boolean;
};

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  variant = 'surface',
  size = ICON_BUTTON_SIZE,
  disabled,
  iconFilled,
}: IconButtonProps) {
  const theme = useTheme();
  const backgroundColor =
    variant === 'brand'
      ? disabled
        ? theme.backgroundElement
        : theme.brand
      : variant === 'surface'
        ? theme.backgroundElement
        : 'transparent';
  const color = disabled ? theme.textSecondary : variant === 'brand' ? theme.brandText : theme.text;
  const slop = Math.max(0, (48 - size) / 2);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      hitSlop={slop}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        { width: size, height: size, borderRadius: size / 2, backgroundColor },
        pressed && Pressed.control,
      ]}
    >
      <Icon name={icon} size={nearestIconSize(size * 0.5)} filled={iconFilled} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
});
