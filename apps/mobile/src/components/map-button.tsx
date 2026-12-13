import { Pressable, StyleSheet, View } from 'react-native';

import type { IconName } from '@eparadar/icons';

import { Icon, type IconSize } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { MapControl, Pressed, Radius, Shadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type MapButtonProps = {
  accessibilityLabel: string;
  onPress: () => void;
  onLongPress?: () => void;
  icon?: IconName;
  iconSize?: IconSize;
  iconFilled?: boolean;
  children?: React.ReactNode;
  variant?: 'surface' | 'brand' | 'selected';
  badge?: number;
  dot?: boolean;
  expanded?: boolean;
  label?: string;
  testID?: string;
};

const BADGE_MIN = Spacing.four - Spacing.two;

export function MapButton({
  accessibilityLabel,
  onPress,
  onLongPress,
  icon,
  iconSize = 24,
  iconFilled,
  children,
  variant = 'surface',
  badge,
  dot,
  expanded,
  label,
  testID,
}: MapButtonProps) {
  const theme = useTheme();
  const backgroundColor =
    variant === 'brand'
      ? theme.brand
      : variant === 'selected'
        ? theme.backgroundSelected
        : theme.backgroundElement;
  const color = variant === 'brand' ? theme.brandText : theme.text;

  const button = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={onPress}
      onLongPress={onLongPress}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor, borderColor: theme.border },
        pressed && Pressed.control,
      ]}
    >
      {children ??
        (icon ? <Icon name={icon} size={iconSize} filled={iconFilled} color={color} /> : null)}
      {dot ? (
        <View
          style={[
            styles.dot,
            { backgroundColor: theme.brand, borderColor: theme.backgroundElement },
          ]}
        />
      ) : null}
      {badge ? (
        <View style={[styles.badge, { backgroundColor: theme.info }]}>
          <ThemedText type="small" style={{ color: theme.brandText }}>
            {badge > 9 ? '9+' : badge}
          </ThemedText>
        </View>
      ) : null}
    </Pressable>
  );

  if (!label) return button;

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.labelPill,
          { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        ]}
      >
        <ThemedText type="smallBold">{label}</ThemedText>
      </View>
      {button}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    width: MapControl.size,
    height: MapControl.size,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: Shadow.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: MapControl.gap },
  labelPill: {
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.twoHalf,
    paddingVertical: Spacing.one,
    boxShadow: Shadow.sm,
  },
  dot: {
    position: 'absolute',
    top: Spacing.one,
    right: Spacing.one,
    width: Spacing.twoHalf,
    height: Spacing.twoHalf,
    borderRadius: Radius.pill,
    borderWidth: Spacing.half,
  },
  badge: {
    position: 'absolute',
    top: -Spacing.one,
    right: -Spacing.one,
    minWidth: BADGE_MIN,
    height: BADGE_MIN,
    paddingHorizontal: Spacing.one,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
