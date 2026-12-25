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
  const [opening, setOpening] = useState(visible);
  const [session, setSession] = useState(0);
  if (visible !== opening) {
    setOpening(visible);
    if (visible) setSession((count) => count + 1);
  }
  return <YearSheet key={session} visible={visible} {...props} />;
}

function YearSheet({ visible, value, onClose, onChange }: YearPickerProps) {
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
    <Sheet visible={visible} onClose={onClose}>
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
