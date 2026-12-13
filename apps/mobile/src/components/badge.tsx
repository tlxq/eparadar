import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type BadgeProps = {
  label: string | number;
  borderColor: string;
  style?: StyleProp<ViewStyle>;
};

export function Badge({ label, borderColor, style }: BadgeProps) {
  const theme = useTheme();

  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={[styles.badge, { backgroundColor: theme.badge, borderColor }, style]}
    >
      <ThemedText type="caption" style={[styles.text, { color: theme.onBadge }]}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minWidth: 18,
    minHeight: 18,
    paddingHorizontal: Spacing.one,
    borderRadius: Radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: Typography.badge,
});
