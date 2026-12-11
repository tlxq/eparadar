import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Pressed, Spacing } from '@/constants/theme';
import { Avatar } from '@/components/avatar';
import { CarPaint } from '@eparadar/theme/colors';
import { CAR_COLORS, carColorHex } from '@/features/map/car-colors';
import { useProfile } from '@/features/profile/hooks';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

const SWATCH = 44;
const MARKER = 30;
const DARK_CHECK = new Set(['vit', 'gul', 'silver', 'orange', 'gron', 'rosa']);

type CarColorPickerProps = {
  value: string | null;
  onChange: (key: string) => void;
  disabled?: boolean;
};

export function CarColorPicker({ value, onChange, disabled }: CarColorPickerProps) {
  const theme = useTheme();
  const selected = CAR_COLORS.find((color) => color.key === value);
  const { data: profile } = useProfile();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <ThemedText type="smallBold">
            {t('carColor.title')}
            {selected ? ` · ${selected.label}` : ''}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {t('carColor.why')}
          </ThemedText>
        </View>
      </View>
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
              <Pressable
                accessibilityRole="radio"
                accessibilityLabel={color.label}
                accessibilityState={{ selected: isSelected, disabled }}
                disabled={disabled}
                onPress={() => onChange(color.key)}
                style={({ pressed }) => [
                  styles.swatch,
                  { backgroundColor: color.hex, borderColor: theme.border },
                  isSelected && { borderColor: theme.text, borderWidth: 3 },
                  pressed && Pressed.control,
                ]}
              >
                {isSelected ? (
                  <Ionicons
                    name="checkmark"
                    size={18}
                    color={DARK_CHECK.has(color.key) ? CarPaint.checkOnLight : CarPaint.checkOnDark}
                  />
                ) : null}
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.one },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  headerText: { flex: 1, gap: Spacing.one },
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
