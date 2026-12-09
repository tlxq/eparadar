import { useEffect, type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Radius, Shadow, Spacing } from '@/constants/theme';
import { useMapFilters, type MapLayer } from '@/features/map/use-map-filters';
import { useTheme } from '@/hooks/use-theme';
import { tapHaptic } from '@/lib/haptics';

export const FILTER_ROW_HEIGHT = 36;

type ThemeColor = 'text' | 'accent' | 'brandOnSurface' | 'warning';

const CHIPS: {
  layer: MapLayer;
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  color: ThemeColor;
}[] = [
  { layer: 'friends', label: t('words.friends'), icon: 'people', color: 'text' },
  { layer: 'ragg', label: t('words.ragga'), icon: 'sparkles', color: 'accent' },
  { layer: 'meets', label: t('mapFilters.meets'), icon: 'calendar', color: 'brandOnSurface' },
  { layer: 'warnings', label: t('mapFilters.warnings'), icon: 'warning', color: 'warning' },
];

export function MapFilterChips({ top }: { top: number }) {
  const theme = useTheme();
  const hidden = useMapFilters((state) => state.hidden);
  const toggle = useMapFilters((state) => state.toggle);
  const load = useMapFilters((state) => state.load);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.scroller, { top }]}
      contentContainerStyle={styles.row}
    >
      {CHIPS.map((chip) => {
        const off = hidden.includes(chip.layer);
        return (
          <Pressable
            key={chip.layer}
            accessibilityRole="switch"
            accessibilityLabel={t('mapFilters.show', { what: chip.label.toLowerCase() })}
            accessibilityState={{ checked: !off }}
            onPress={() => {
              tapHaptic();
              toggle(chip.layer);
            }}
            style={({ pressed }) => [
              styles.chip,
              { backgroundColor: theme.backgroundElement, borderColor: theme.separator },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name={off ? 'eye-off-outline' : chip.icon}
              size={15}
              color={off ? theme.textSecondary : theme[chip.color]}
            />
            <ThemedText
              type="smallBold"
              themeColor={off ? 'textSecondary' : 'text'}
              style={off && styles.off}
            >
              {chip.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroller: { position: 'absolute', left: 0, right: 0, flexGrow: 0 },
  row: { gap: Spacing.two, paddingHorizontal: Spacing.three },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    height: FILTER_ROW_HEIGHT,
    flexShrink: 0,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: Shadow.sm,
  },
  pressed: { opacity: 0.8 },
  off: { textDecorationLine: 'line-through' },
});
