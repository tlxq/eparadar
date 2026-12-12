import { useEffect, useState } from 'react';
import type { IconName } from '@eparadar/icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/icon';

import { Sheet } from '@/components/sheet';
import { Switch } from '@/components/switch';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Pressed, Radius, Shadow, Spacing } from '@/constants/theme';
import { useMapFilters, type MapLayer } from '@/features/map/use-map-filters';
import { useTheme } from '@/hooks/use-theme';
import { tapHaptic } from '@/lib/haptics';

export const MAP_BUTTON = 48;

type ThemeColor = 'text' | 'brandOnSurface' | 'info' | 'warning';

const LAYERS: {
  layer: MapLayer;
  label: string;
  icon: IconName;
  color: ThemeColor;
}[] = [
  { layer: 'friends', label: t('words.friends'), icon: 'users', color: 'text' },
  { layer: 'ragg', label: t('words.ragga'), icon: 'sparkle', color: 'brandOnSurface' },
  { layer: 'meets', label: t('mapFilters.meets'), icon: 'calendar-blank', color: 'info' },
  { layer: 'warnings', label: t('mapFilters.warnings'), icon: 'warning', color: 'warning' },
];

export function MapLayersButton() {
  const theme = useTheme();
  const hidden = useMapFilters((state) => state.hidden);
  const toggle = useMapFilters((state) => state.toggle);
  const load = useMapFilters((state) => state.load);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    load();
  }, [load]);

  const someHidden = hidden.length > 0;

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={someHidden ? t('mapFilters.openSomeHidden') : t('mapFilters.open')}
        onPress={() => {
          tapHaptic();
          setOpen(true);
        }}
        hitSlop={4}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: theme.backgroundElement, borderColor: theme.border },
          pressed && Pressed.control,
        ]}
      >
        <Icon name="stack" size={24} color={theme.text} />
        {someHidden ? (
          <View
            style={[
              styles.dot,
              { backgroundColor: theme.brand, borderColor: theme.backgroundElement },
            ]}
          />
        ) : null}
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <ThemedText type="caption" themeColor="textSecondary" style={styles.title}>
          {t('mapFilters.title')}
        </ThemedText>
        {LAYERS.map((item) => {
          const on = !hidden.includes(item.layer);
          return (
            <View key={item.layer} style={styles.row}>
              <Icon
                name={item.icon}
                size={24}
                color={on ? theme[item.color] : theme.textSecondary}
              />
              <ThemedText type="headline" style={styles.label}>
                {item.label}
              </ThemedText>
              <Switch
                accessibilityLabel={t('mapFilters.show', { what: item.label.toLowerCase() })}
                value={on}
                onValueChange={() => toggle(item.layer)}
              />
            </View>
          );
        })}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    width: MAP_BUTTON,
    height: MAP_BUTTON,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: Shadow.sm,
  },
  dot: {
    position: 'absolute',
    top: Spacing.one,
    right: Spacing.one,
    width: 12,
    height: 12,
    borderRadius: Radius.pill,
    borderWidth: 2,
  },
  title: { paddingHorizontal: Spacing.two, paddingBottom: Spacing.one },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 56,
    paddingHorizontal: Spacing.two,
  },
  label: { flex: 1 },
});
