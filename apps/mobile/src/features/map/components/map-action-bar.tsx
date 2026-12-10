import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { DropdownMenu, useDropdown, type MenuItem } from '@/components/dropdown-menu';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Radius, Shadow, Spacing } from '@/constants/theme';
import { MAP_BUTTON } from '@/features/map/components/map-layers-button';
import { useTheme } from '@/hooks/use-theme';

type MapActionBarProps = {
  bottom: number;
  onPlaceRagga: () => void;
  onPlaceWarning: () => void;
  onPlaceMeet: () => void;
  onLocate: () => void;
  following: boolean;
  locating: boolean;
};

export function MapActionBar({
  bottom,
  onPlaceRagga,
  onPlaceWarning,
  onPlaceMeet,
  onLocate,
  following,
  locating,
}: MapActionBarProps) {
  const theme = useTheme();
  const { ref: addRef, anchor: addAnchor, open: openAdd, close: closeAdd } = useDropdown();

  const addItems: MenuItem[] = [
    {
      label: t('words.ragga'),
      icon: 'sparkles-outline',
      hint: t('map.raggaHint'),
      onPress: onPlaceRagga,
    },
    {
      label: t('words.warning'),
      icon: 'warning-outline',
      hint: t('map.warningHint'),
      onPress: onPlaceWarning,
    },
    {
      label: t('words.meet'),
      icon: 'calendar-outline',
      hint: t('map.meetHint'),
      onPress: onPlaceMeet,
    },
  ];

  const locateColor = following ? theme.brandText : theme.text;

  return (
    <>
      <View style={[styles.column, { bottom }]} pointerEvents="box-none">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={following ? t('mapActions.following') : t('mapActions.follow')}
          accessibilityState={{ selected: following }}
          onPress={onLocate}
          hitSlop={4}
          style={({ pressed }) => [
            styles.round,
            {
              backgroundColor: following ? theme.brand : theme.backgroundElement,
              borderColor: following ? theme.brand : theme.border,
            },
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name={
              locating && !following
                ? 'ellipsis-horizontal'
                : following
                  ? 'navigate'
                  : 'locate-outline'
            }
            size={22}
            color={locateColor}
          />
        </Pressable>
        <View ref={addRef} collapsable={false}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('words.placeOnMap')}
            accessibilityState={{ expanded: !!addAnchor }}
            onPress={openAdd}
            style={({ pressed }) => [
              styles.place,
              { backgroundColor: theme.brand },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="add" size={24} color={theme.brandText} />
            <ThemedText type="smallBold" style={{ color: theme.brandText }}>
              {t('words.place')}
            </ThemedText>
          </Pressable>
        </View>
      </View>
      <DropdownMenu
        anchor={addAnchor}
        items={addItems}
        onClose={closeAdd}
        align="end"
        placement="auto"
        title={t('words.placeOnMap')}
      />
    </>
  );
}

const styles = StyleSheet.create({
  column: {
    position: 'absolute',
    right: Spacing.three,
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  round: {
    width: MAP_BUTTON,
    height: MAP_BUTTON,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: Shadow.sm,
  },
  place: {
    height: MAP_BUTTON,
    borderRadius: Radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.four,
    boxShadow: Shadow.sm,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.96 }] },
});
