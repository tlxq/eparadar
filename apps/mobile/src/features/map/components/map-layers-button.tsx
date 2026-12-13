import { useEffect, useState } from 'react';
import type { IconName } from '@eparadar/icons';
import { StyleSheet, View } from 'react-native';
import { Icon } from '@/components/icon';

import { MapButton } from '@/components/map-button';
import { Sheet } from '@/components/sheet';
import { Switch } from '@/components/switch';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { MapControl, Spacing } from '@/constants/theme';
import { useMapFilters, type MapLayer } from '@/features/map/use-map-filters';
import { useTheme } from '@/hooks/use-theme';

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
  { layer: 'warnings', label: t('mapFilters.warnings'), icon: 'warning-circle', color: 'warning' },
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
      <MapButton
        icon="stack"
        dot={someHidden}
        accessibilityLabel={someHidden ? t('mapFilters.openSomeHidden') : t('mapFilters.open')}
        onPress={() => setOpen(true)}
      />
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
  title: { paddingHorizontal: Spacing.two, paddingBottom: Spacing.one },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: MapControl.size + Spacing.two,
    paddingHorizontal: Spacing.two,
  },
  label: { flex: 1 },
});
