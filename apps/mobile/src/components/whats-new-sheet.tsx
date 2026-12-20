import { IconTile } from '@/components/icon-tile';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Sheet } from '@/components/sheet';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { t } from '@/i18n';

type WhatsNewSheetProps = {
  lines: readonly string[] | null;
  onClose: () => void;
};

export function WhatsNewSheet({ lines, onClose }: WhatsNewSheetProps) {
  return (
    <Sheet visible={!!lines} onClose={onClose} style={styles.sheet}>
      <IconTile icon="sparkle" tone="raised" size={56} style={styles.iconTile} />
      <ThemedText type="subtitle" accessibilityRole="header" style={styles.center}>
        {t('whatsNew.title')}
      </ThemedText>
      {lines?.map((line) => (
        <ThemedText key={line} type="small" themeColor="textSecondary" style={styles.center}>
          {line}
        </ThemedText>
      ))}
      <View style={styles.buttons}>
        <Button label={t('common.done')} onPress={onClose} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: Spacing.four, gap: Spacing.two },
  iconTile: {
    alignSelf: 'center',
    marginBottom: Spacing.one,
  },
  center: { textAlign: 'center' },
  buttons: { marginTop: Spacing.three },
});
