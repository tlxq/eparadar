import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { Sheet } from '@/components/sheet';
import { Tappable } from '@/components/tappable';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { CarPaint } from '@eparadar/theme/colors';
import { CAR_COLORS, carColorHex } from '@/features/map/car-colors';
import { useProfile } from '@/features/profile/hooks';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

const SWATCH = 44;
const DOT = 28;
const MARKER = 30;
const DARK_CHECK = new Set(['vit', 'gul', 'silver', 'orange', 'gron', 'rosa']);

type CarColorPickerProps = {
  value: string | null;
  onChange: (key: string) => void;
  disabled?: boolean;
};

export function CarColorPicker({ value, onChange, disabled }: CarColorPickerProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const selected = CAR_COLORS.find((color) => color.key === value);
  const { data: profile } = useProfile();

  function pick(key: string) {
    onChange(key);
    setOpen(false);
  }

  return (
    <>
      <ListRow
        title={t('carColor.title')}
        subtitle={selected?.label ?? t('car.standardColor')}
        accessibilityLabel={`${t('carColor.title')}, ${selected?.label ?? t('car.standardColor')}`}
        onPress={disabled ? undefined : () => setOpen(true)}
        leading={
          <View
            style={[styles.dot, { backgroundColor: carColorHex(value), borderColor: theme.border }]}
          />
        }
        trailing={<Icon name="caret-right" size={20} color={theme.textSecondary} />}
      />
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <ThemedText type="subtitle">{t('carColor.title')}</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {t('carColor.why')}
        </ThemedText>
        <View style={styles.preview}>
          <View style={[styles.marker, { borderColor: carColorHex(value) }]}>
            <Avatar
              name={profile?.display_name ?? '?'}
              avatarPath={profile?.avatar_url}
              size={MARKER}
            />
          </View>
          <ThemedText type="caption" themeColor="textSecondary">
            {t('carColor.preview')}
          </ThemedText>
        </View>
        <View style={styles.row} accessibilityRole="radiogroup">
          {CAR_COLORS.map((color) => {
            const isSelected = color.key === value;
            return (
              <View key={color.key} style={styles.cell}>
                <Tappable
                  accessibilityRole="radio"
                  accessibilityLabel={color.label}
                  accessibilityState={{ selected: isSelected, disabled }}
                  disabled={disabled}
                  onPress={() => pick(color.key)}
                  feedback="control"
                  style={[
                    styles.swatch,
                    { backgroundColor: color.hex, borderColor: theme.border },
                    isSelected && { borderColor: theme.text, borderWidth: 3 },
                  ]}
                >
                  {isSelected ? (
                    <Icon
                      name="check"
                      size={20}
                      color={
                        DARK_CHECK.has(color.key) ? CarPaint.checkOnLight : CarPaint.checkOnDark
                      }
                    />
                  ) : null}
                </Tappable>
              </View>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 1 },
  marker: { borderWidth: 3, borderRadius: MARKER, padding: Spacing.half },
  preview: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  row: { flexDirection: 'row', flexWrap: 'wrap', marginTop: Spacing.one },
  cell: { width: '20%', alignItems: 'center', paddingVertical: Spacing.one },
  swatch: {
    width: SWATCH,
    height: SWATCH,
    borderRadius: SWATCH / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
