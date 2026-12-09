import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Sheet } from '@/components/sheet';
import { ThemedText } from '@/components/themed-text';
import { Common } from '@/constants/strings';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useConfirmStore } from '@/store/confirm';

export function ConfirmSheetHost() {
  const theme = useTheme();
  const request = useConfirmStore((state) => state.request);
  const answer = useConfirmStore((state) => state.answer);

  const tone = request?.destructive ? theme.danger : theme.brandOnSurface;
  const icon = request?.icon ?? (request?.destructive ? 'trash-outline' : 'help-circle-outline');

  return (
    <Sheet
      visible={!!request}
      onClose={() => answer(false)}
      closeLabel={request?.cancelLabel ?? Common.cancel}
      style={styles.sheet}
    >
      {request ? (
        <>
          <View style={[styles.iconTile, { backgroundColor: `${tone}24` }]}>
            <Ionicons name={icon} size={26} color={tone} />
          </View>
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
              label={request.cancelLabel ?? Common.cancel}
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
    width: 56,
    height: 56,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  center: { textAlign: 'center' },
  buttons: { gap: Spacing.one, marginTop: Spacing.three },
});
