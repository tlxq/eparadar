import { IconTile } from '@/components/icon-tile';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Sheet } from '@/components/sheet';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Spacing } from '@/constants/theme';
import { useConfirmStore } from '@/store/confirm';

export function ConfirmSheetHost() {
  const request = useConfirmStore((state) => state.request);
  const answer = useConfirmStore((state) => state.answer);

  const icon = request?.icon ?? (request?.destructive ? 'trash' : 'question');

  return (
    <Sheet visible={!!request} onClose={() => answer(false)} style={styles.sheet}>
      {request ? (
        <>
          <IconTile
            icon={icon}
            tone={request.destructive ? 'danger' : 'brand'}
            size={56}
            style={styles.iconTile}
          />
          <ThemedText type="subtitle" accessibilityRole="header" style={styles.center}>
            {request.title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            {request.message}
          </ThemedText>
          <View style={styles.buttons}>
            <Button
              label={request.confirmLabel}
              tone={request.destructive ? 'danger' : 'brand'}
              onPress={() => answer(true)}
            />
            <Button
              label={request.cancelLabel ?? t('common.cancel')}
              variant="ghost"
              onPress={() => answer(false)}
            />
          </View>
        </>
      ) : null}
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
  buttons: { gap: Spacing.one, marginTop: Spacing.three },
});
