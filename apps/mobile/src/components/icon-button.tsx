import type { IconName } from '@eparadar/icons';
import { Icon, nearestIconSize } from '@/components/icon';
import { Pressable, StyleSheet, View } from 'react-native';

import { Pressed, Spacing } from '@/constants/theme';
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
  dot?: boolean;
  testID?: string;
};

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  variant = 'surface',
  size = ICON_BUTTON_SIZE,
  disabled,
  iconFilled,
  dot,
  testID,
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
      testID={testID}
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
      {dot ? (
        <View
          testID="icon-button-dot"
          style={[styles.dot, { backgroundColor: theme.brand, borderColor: theme.background }]}
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  dot: {
    position: 'absolute',
    top: Spacing.one,
    right: Spacing.one,
    width: Spacing.twoHalf,
    height: Spacing.twoHalf,
    borderRadius: Spacing.twoHalf / 2,
    borderWidth: Spacing.half,
  },
});
