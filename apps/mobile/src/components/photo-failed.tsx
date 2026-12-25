import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/icon';
import { Tappable } from '@/components/tappable';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

export function PhotoFailed({
  onRetry,
  compact = false,
  style,
}: {
  onRetry: () => void;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <Tappable
      accessibilityLabel={t('photo.failedLabel')}
      onPress={onRetry}
      style={[styles.box, { backgroundColor: theme.backgroundSelected }, style]}
    >
      <Icon name="image" size={compact ? 20 : 24} color={theme.textSecondary} />
      <ThemedText
        type={compact ? 'caption' : 'small'}
        themeColor="textSecondary"
        numberOfLines={compact ? 2 : undefined}
        style={styles.text}
      >
        {t('photo.failed')}
      </ThemedText>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    padding: Spacing.two,
  },
  text: { textAlign: 'center' },
});
