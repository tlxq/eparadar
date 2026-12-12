import type { IconName } from '@eparadar/icons';
import { Icon } from '@/components/icon';
import { Pressable, StyleSheet } from 'react-native';

import { Pressed, Radius, Spacing } from '@/constants/theme';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';

type FabProps = {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
};

export function Fab({ icon, accessibilityLabel, onPress }: FabProps) {
  const theme = useTheme();
  const bottom = useTabBarInset();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.fab,
        { bottom, backgroundColor: theme.brand, boxShadow: `0 10px 24px ${theme.brand}66` },
        pressed && Pressed.control,
      ]}
    >
      <Icon name={icon} size={24} color={theme.brandText} />
    </Pressable>
  );
}

const SIZE = 56;

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: Spacing.three,
    width: SIZE,
    height: SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
