import type { IconName } from '@eparadar/icons';
import { Icon } from '@/components/icon';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Pressed, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type EmptyStateProps = {
  icon: IconName;
  title: string;
  message: string;
  action?: { label: string; onPress: () => void; icon?: IconName };
  secondaryAction?: { label: string; onPress: () => void };
};

export function EmptyState({ icon, title, message, action, secondaryAction }: EmptyStateProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <View style={[styles.iconTile, { backgroundColor: theme.backgroundElement }]}>
        <Icon name={icon} size={24} color={theme.brandOnSurface} />
      </View>
      <ThemedText type="headline" style={styles.center}>
        {title}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={[styles.center, styles.message]}>
        {message}
      </ThemedText>
      {action ? (
        <View style={styles.action}>
          <Button label={action.label} icon={action.icon} size="sm" onPress={action.onPress} />
        </View>
      ) : null}
      {secondaryAction ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={secondaryAction.label}
          hitSlop={8}
          style={({ pressed }) => [styles.link, pressed && Pressed.control]}
          onPress={secondaryAction.onPress}
        >
          <ThemedText type="small" themeColor="brandOnSurface" style={styles.linkText}>
            {secondaryAction.label}
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.six,
    paddingHorizontal: Spacing.four,
  },
  iconTile: {
    width: 64,
    height: 64,
    borderRadius: Radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  center: { textAlign: 'center' },
  message: { maxWidth: 280 },
  action: { marginTop: Spacing.two },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { textDecorationLine: 'underline' },
});
