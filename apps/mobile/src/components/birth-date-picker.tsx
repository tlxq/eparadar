import { MINIMUM_AGE } from '@eparadar/legal';
import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { WheelPicker } from '@/components/wheel-picker';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { MONTH_NAMES, ageOn, daysInMonth, toBirthDate, type DateParts } from '@/lib/age';

const FIRST_YEAR = 1900;

type BirthDatePickerProps = {
  value: DateParts;
  onChange: (value: DateParts) => void;
  now?: Date;
};

export function BirthDatePicker({ value, onChange, now = new Date() }: BirthDatePickerProps) {
  const years = Array.from({ length: now.getFullYear() - FIRST_YEAR + 1 }, (_, i) =>
    String(FIRST_YEAR + i),
  );
  const days = Array.from({ length: daysInMonth(value.year, value.month) }, (_, i) =>
    String(i + 1),
  );

  function change(next: Partial<DateParts>) {
    const merged = { ...value, ...next };
    onChange({ ...merged, day: Math.min(merged.day, daysInMonth(merged.year, merged.month)) });
  }

  return (
    <View style={styles.row}>
      <WheelPicker
        label={t('birthDate.day')}
        testID="birth-day"
        items={days}
        index={value.day - 1}
        onChange={(index) => change({ day: index + 1 })}
      />
      <WheelPicker
        label={t('birthDate.month')}
        testID="birth-month"
        flex={2}
        items={MONTH_NAMES}
        index={value.month - 1}
        onChange={(index) => change({ month: index + 1 })}
      />
      <WheelPicker
        label={t('birthDate.year')}
        testID="birth-year"
        flex={1.4}
        items={years}
        index={value.year - FIRST_YEAR}
        onChange={(index) => change({ year: FIRST_YEAR + index })}
      />
    </View>
  );
}

export function minimumAgeParts(now = new Date()): DateParts {
  const month = now.getMonth() + 1;
  const year = now.getFullYear() - MINIMUM_AGE;
  return { year, month, day: Math.min(now.getDate(), daysInMonth(year, month)) };
}

export function PickedAge({
  value,
  picked,
  now = new Date(),
}: {
  value: DateParts;
  picked: boolean;
  now?: Date;
}) {
  const age = ageOn(toBirthDate(value), now);
  if (!picked) {
    return (
      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.age}>
        {t('birthDate.pick')}
      </ThemedText>
    );
  }
  if (age < 0) return null;
  return (
    <ThemedText type="smallBold" themeColor="textSecondary" style={styles.age}>
      {t('birthDate.age', { age })}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two },
  age: { textAlign: 'center' },
});
