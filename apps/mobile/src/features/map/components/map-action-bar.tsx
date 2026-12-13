import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MapButton } from '@/components/map-button';
import { Scrim } from '@/components/scrim';
import { MapControl, Overlay } from '@/constants/theme';
import { MeetKindSheet } from '@/features/map/components/meet-kind-sheet';
import { WarningKindSheet } from '@/features/map/components/warning-kind-sheet';
import type { MeetupVibe } from '@/features/map/map-icons';
import type { WarningType } from '@/features/map/spots';
import { t } from '@/i18n';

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
  const [dialOpen, setDialOpen] = useState(false);
  const [kindOpen, setKindOpen] = useState(false);
  const [warningOpen, setWarningOpen] = useState(false);
  const closeDial = useCallback(() => setDialOpen(false), []);

  const pick = (action: () => void) => () => {
    setDialOpen(false);
    action();
  };

  return (
    <>
      {dialOpen ? (
        <View style={styles.fill} pointerEvents="box-none">
          <View
            style={[StyleSheet.absoluteFill, { backgroundColor: Overlay.scrimLight }]}
            pointerEvents="none"
          />
          <Scrim onClose={closeDial} testID="dial-scrim" />
        </View>
      ) : null}
      <View style={[styles.column, { bottom }]} pointerEvents="box-none">
        {dialOpen ? (
          <View style={styles.dial} testID="place-dial">
            <MapButton
              icon="sparkle"
              label={t('words.ragga')}
              accessibilityLabel={t('words.ragga')}
              onPress={pick(onPlaceRagga)}
            />
            <MapButton
              icon="warning-circle"
              label={t('words.warning')}
              accessibilityLabel={t('words.warning')}
              onPress={pick(() => setWarningOpen(true))}
            />
            <MapButton
              icon="calendar-blank"
              label={t('words.meet')}
              accessibilityLabel={t('words.meet')}
              onPress={pick(() => setKindOpen(true))}
            />
          </View>
        ) : (
          <MapButton
            icon={
              locating && !following ? 'dots-three' : following ? 'navigation-arrow' : 'crosshair'
            }
            iconFilled={following}
            variant={following ? 'brand' : 'surface'}
            accessibilityLabel={following ? t('mapActions.following') : t('mapActions.follow')}
            onPress={onLocate}
          />
        )}
        <MapButton
          icon={dialOpen ? 'x' : 'plus'}
          variant={dialOpen ? 'surface' : 'brand'}
          expanded={dialOpen}
          accessibilityLabel={dialOpen ? t('common.close') : t('words.placeOnMap')}
          onPress={() => setDialOpen((open) => !open)}
        />
      </View>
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
  fill: { ...StyleSheet.absoluteFill },
  column: {
    position: 'absolute',
    right: MapControl.edge,
    alignItems: 'flex-end',
    gap: MapControl.gap,
  },
  dial: { alignItems: 'flex-end', gap: MapControl.gap },
});
