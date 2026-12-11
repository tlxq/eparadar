import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Radius, Shadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type PlacingControlsProps = {
  bottom: number;
  ready: boolean;
  moving?: boolean;
  tip?: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export function PlacingControls({
  bottom,
  ready,
  moving,
  tip,
  onCancel,
  onConfirm,
}: PlacingControlsProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <>
      <View
        pointerEvents="none"
        style={[
          styles.hint,
          { top: insets.top + Spacing.two, backgroundColor: theme.backgroundElement },
        ]}
      >
        <ThemedText type="smallBold">
          {moving ? t('placing.dragMeet') : t('placing.drag')}
        </ThemedText>
        {tip ? (
          <ThemedText type="caption" themeColor="textSecondary">
            {tip}
          </ThemedText>
        ) : null}
      </View>
      <View style={[styles.bar, { bottom }]}>
        <View style={styles.cancel}>
          <Button label={t('common.cancel')} variant="secondary" onPress={onCancel} />
        </View>
        <View style={styles.confirm}>
          <Button
            label={moving ? t('placing.moveHere') : t('placing.placeHere')}
            onPress={onConfirm}
            disabled={!ready}
          />
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  hint: {
    position: 'absolute',
    left: Spacing.four,
    right: Spacing.four,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    boxShadow: Shadow.sm,
  },
  bar: {
    position: 'absolute',
    left: Spacing.four,
    right: Spacing.four,
    flexDirection: 'row',
    gap: Spacing.two,
  },
  cancel: { flex: 1 },
  confirm: { flex: 2 },
});
