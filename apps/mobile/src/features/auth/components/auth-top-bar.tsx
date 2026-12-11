import { StyleSheet, View } from 'react-native';

import { HeaderBar } from '@/components/header-bar';
import { IconButton } from '@/components/icon-button';
import { t } from '@/i18n';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type AuthTopBarProps = {
  onBack?: () => void;
  step?: number;
  total?: number;
};

export function AuthTopBar({ onBack, step, total }: AuthTopBarProps) {
  const theme = useTheme();
  const showSteps = step !== undefined && total !== undefined;

  return (
    <View style={styles.wrap}>
      <HeaderBar
        title={showSteps ? t('common.stepOf', { step, total }) : undefined}
        left={
          onBack ? (
            <IconButton
              icon="chevron-back"
              variant="plain"
              accessibilityLabel={t('common.back')}
              onPress={onBack}
            />
          ) : null
        }
      />
      {showSteps ? (
        <View
          style={styles.bar}
          accessibilityRole="progressbar"
          accessibilityLabel={t('common.stepOf', { step, total })}
          accessibilityValue={{ min: 1, max: total, now: step }}
        >
          {Array.from({ length: total }, (_, index) => (
            <View
              key={index}
              style={[
                styles.segment,
                {
                  backgroundColor: index < step ? theme.brand : theme.backgroundSelected,
                },
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  bar: { flexDirection: 'row', gap: Spacing.one },
  segment: { flex: 1, height: 4, borderRadius: Radius.pill },
});
