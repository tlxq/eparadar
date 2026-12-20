import { useState } from 'react';
import { IconTile } from '@/components/icon-tile';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Spacing } from '@/constants/theme';

type ErrorStateProps = {
  message: string;
  onRetry: () => unknown;
};

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  const [retrying, setRetrying] = useState(false);

  async function retry() {
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  }

  return (
    <View accessibilityRole="alert" style={styles.container}>
      <IconTile icon="cloud-slash" tone="danger" style={styles.iconTile} />
      <ThemedText style={[styles.center, styles.message]}>{message}</ThemedText>
      <View style={styles.action}>
        <Button
          label={t('common.retry')}
          icon="arrow-clockwise"
          size="sm"
          variant="secondary"
          loading={retrying}
          onPress={retry}
        />
      </View>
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
});
