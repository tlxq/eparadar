import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Sheet } from '@/components/sheet';
import { ThemedText } from '@/components/themed-text';
import { WheelPicker } from '@/components/wheel-picker';
import { Spacing } from '@/constants/theme';
import { DEFAULT_PICKER_YEAR, carYears } from '@/features/cars/car-makes';
import { t } from '@/i18n';

type YearPickerProps = {
  visible: boolean;
  value: number | null;
  onClose: () => void;
  onChange: (year: number | null) => void;
};

export function YearPicker({ visible, ...props }: YearPickerProps) {
  return visible ? <YearSheet {...props} /> : null;
}

function YearSheet({ value, onClose, onChange }: Omit<YearPickerProps, 'visible'>) {
  const years = carYears();
  const [draft, setDraft] = useState(value ?? DEFAULT_PICKER_YEAR);
  const index = Math.max(0, years.indexOf(draft));

  function done() {
    onChange(draft);
    onClose();
  }

  function clear() {
    onChange(null);
    onClose();
  }

  return (
    <Sheet visible onClose={onClose}>
      <ThemedText type="subtitle">{t('car.year')}</ThemedText>
      <WheelPicker
        label={t('car.year')}
        testID="car-year"
        items={years.map(String)}
        index={index}
        onChange={(next) => setDraft(years[next])}
      />
      <View style={styles.actions}>
        <Button label={t('common.done')} onPress={done} />
        {value ? (
          <Button label={t('carForm.clearYear')} variant="secondary" onPress={clear} />
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  actions: { gap: Spacing.two, marginTop: Spacing.two },
});
