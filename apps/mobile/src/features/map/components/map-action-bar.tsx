import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/icon';

import { ActionSheet, type SheetAction } from '@/components/action-sheet';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Pressed, Radius, Shadow, Spacing } from '@/constants/theme';
import { MeetKindSheet } from '@/features/map/components/meet-kind-sheet';
import { WarningKindSheet } from '@/features/map/components/warning-kind-sheet';
import type { MeetupVibe } from '@/features/map/map-icons';
import type { WarningType } from '@/features/map/spots';
import { MAP_BUTTON } from '@/features/map/components/map-layers-button';
import { useTheme } from '@/hooks/use-theme';

type MapActionBarProps = {
  bottom: number;
  onPlaceRagga: () => void;
  onPlaceWarning: (type: WarningType) => void;
  onPlaceMeet: (vibe: MeetupVibe) => void;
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
  const [addOpen, setAddOpen] = useState(false);
  const [kindOpen, setKindOpen] = useState(false);
  const [warningOpen, setWarningOpen] = useState(false);

  const addItems: SheetAction[] = [
    {
      label: t('words.ragga'),
      icon: 'sparkle',
      hint: t('map.raggaHint'),
      onPress: onPlaceRagga,
    },
    {
      label: t('words.warning'),
      icon: 'warning',
      hint: t('map.warningHint'),
      onPress: () => setWarningOpen(true),
    },
    {
      label: t('words.meet'),
      icon: 'calendar-blank',
      hint: t('map.meetHint'),
      onPress: () => setKindOpen(true),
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
            pressed && Pressed.control,
          ]}
        >
          <Icon
            name={
              locating && !following ? 'dots-three' : following ? 'navigation-arrow' : 'crosshair'
            }
            size={24}
            filled={following}
            color={locateColor}
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('words.placeOnMap')}
          accessibilityState={{ expanded: addOpen }}
          onPress={() => setAddOpen(true)}
          style={({ pressed }) => [
            styles.place,
            { backgroundColor: theme.brand },
            pressed && Pressed.control,
          ]}
        >
          <Icon name="plus" size={24} color={theme.brandText} />
          <ThemedText type="smallBold" style={{ color: theme.brandText }}>
            {t('words.place')}
          </ThemedText>
        </Pressable>
      </View>
      <ActionSheet
        visible={addOpen}
        title={t('words.placeOnMap')}
        actions={addItems}
        onClose={() => setAddOpen(false)}
      />
      <MeetKindSheet visible={kindOpen} onClose={() => setKindOpen(false)} onPick={onPlaceMeet} />
      <WarningKindSheet
        visible={warningOpen}
        onClose={() => setWarningOpen(false)}
        onPick={onPlaceWarning}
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
});
