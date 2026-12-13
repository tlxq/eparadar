import { StyleSheet, View } from 'react-native';

import { Chip } from '@/components/chip';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { t } from '@/i18n';

type PrecisionPickerProps = {
  approximate: boolean;
  onChange: (approximate: boolean) => void;
  disabled?: boolean;
  hint?: string;
};

export function PrecisionPicker({ approximate, onChange, disabled, hint }: PrecisionPickerProps) {
  return (
    <View style={styles.container}>
      <View
        style={styles.chips}
        accessibilityRole="radiogroup"
        accessibilityLabel={t('precision.label')}
      >
        <Chip
          role="radio"
          label={t('precision.approximate')}
          selected={approximate}
          disabled={disabled}
          onPress={() => onChange(true)}
        />
        <Chip
          role="radio"
          label={t('precision.exact')}
          selected={!approximate}
          disabled={disabled}
          onPress={() => onChange(false)}
        />
      </View>
      <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
        {hint ?? (approximate ? t('precision.approximateHint') : t('precision.exactHint'))}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
