import type { IconName } from '@eparadar/icons';
import { IconTile } from '@/components/icon-tile';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Pressed, Spacing } from '@/constants/theme';

type EmptyStateProps = {
  icon: IconName;
  title: string;
  message: string;
  action?: { label: string; onPress: () => void; icon?: IconName };
  secondaryAction?: { label: string; onPress: () => void };
};

export function EmptyState({ icon, title, message, action, secondaryAction }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <IconTile icon={icon} style={styles.iconTile} />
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
    marginBottom: Spacing.one,
  },
  center: { textAlign: 'center' },
  message: { maxWidth: 280 },
  action: { marginTop: Spacing.two },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { textDecorationLine: 'underline' },
});
