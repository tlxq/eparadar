import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Sheet } from '@/components/sheet';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

type WhatsNewSheetProps = {
  lines: readonly string[] | null;
  onClose: () => void;
};

export function WhatsNewSheet({ lines, onClose }: WhatsNewSheetProps) {
  const theme = useTheme();

  return (
    <Sheet visible={!!lines} onClose={onClose} style={styles.sheet}>
      <View style={[styles.iconTile, { backgroundColor: theme.backgroundSelected }]}>
        <Ionicons name="sparkles-outline" size={26} color={theme.brandOnSurface} />
      </View>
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
    width: 56,
    height: 56,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  center: { textAlign: 'center' },
  buttons: { marginTop: Spacing.three },
});
