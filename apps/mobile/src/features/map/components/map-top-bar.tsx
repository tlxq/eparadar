import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { Button } from '@/components/button';
import { GhostToggleIcon } from '@/components/ghost-toggle-icon';
import { ListRow } from '@/components/list-row';
import { MapButton } from '@/components/map-button';
import { Popover } from '@/components/popover';
import { ThemedText } from '@/components/themed-text';
import { MapControl, Spacing } from '@/constants/theme';
import { MapLayersButton } from '@/features/map/components/map-layers-button';
import { useSharingToggle } from '@/features/map/use-sharing-toggle';
import { useMeetups } from '@/features/meetups/hooks';
import { formatMeetupTime, meetupPhase } from '@/features/meetups/time';
import { useTheme } from '@/hooks/use-theme';
import { hiddenUntilText } from '@/lib/hide-timer';
import { t } from '@/i18n';

type MapTopBarProps = {
  top: number;
  ghost: boolean;
  hiddenUntil: string | null;
};

const GHOST_POPOVER_WIDTH = 216;
const MEETUP_POPOVER_WIDTH = 248;
const MEETUP_LIMIT = 3;

export function MapTopBar({ top, ghost, hiddenUntil }: MapTopBarProps) {
  const theme = useTheme();
  const { toggleSharing, hide, show, busy } = useSharingToggle();
  const { data: meetups } = useMeetups();
  const [ghostOpen, setGhostOpen] = useState(false);
  const [meetsOpen, setMeetsOpen] = useState(false);

  const upcoming = (meetups ?? []).filter((meetup) => meetupPhase(meetup.starts_at) !== 'over');
  const popoverTop = top + MapControl.size + MapControl.gap;
  const hiddenText = hiddenUntilText(hiddenUntil);
  const status = hiddenText
    ? t('hide.until', { time: hiddenText })
    : ghost
      ? t('mapActions.ghostOn')
      : t('mapActions.sharing');
  const ghostLabel = ghost ? t('meMenu.ghostTurnOff') : t('meMenu.ghostTurnOn');

  return (
    <>
      <View style={[styles.row, { top }]} pointerEvents="box-none">
        <MapButton
          accessibilityLabel={ghostLabel}
          variant={ghost ? 'selected' : 'surface'}
          expanded={ghostOpen}
          onPress={() => setGhostOpen(true)}
          onLongPress={ghost ? undefined : () => void toggleSharing(false)}
          testID="ghost-button"
        >
          <GhostToggleIcon size={24} color={theme.text} on={ghost} />
        </MapButton>
        <View style={styles.right}>
          <MapButton
            icon="calendar-blank"
            badge={upcoming.length}
            expanded={meetsOpen}
            accessibilityLabel={
              upcoming.length > 0
                ? t('mapActions.meetupsCount', { count: upcoming.length })
                : t('words.meet')
            }
            onPress={() => setMeetsOpen(true)}
            testID="meetups-button"
          />
          <MapLayersButton />
        </View>
      </View>
      <Popover
        visible={ghostOpen}
        onClose={() => setGhostOpen(false)}
        top={popoverTop}
        side="left"
        width={GHOST_POPOVER_WIDTH}
        testID="ghost-popover"
      >
        <ThemedText type="small" themeColor="textSecondary" style={styles.status}>
          {status}
        </ThemedText>
        <Button
          label={ghostLabel}
          variant={ghost ? 'primary' : 'secondary'}
          loading={busy}
          onPress={() => {
            setGhostOpen(false);
            void (ghost ? show(hiddenUntil) : hide());
          }}
        />
      </Popover>
      <Popover
        visible={meetsOpen}
        onClose={() => setMeetsOpen(false)}
        top={popoverTop}
        side="right"
        offset={MapControl.edge}
        width={MEETUP_POPOVER_WIDTH}
        testID="meetups-popover"
      >
        {upcoming.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary" style={styles.status}>
            {t('mapActions.noMeetups')}
          </ThemedText>
        ) : (
          upcoming.slice(0, MEETUP_LIMIT).map((meetup) => (
            <ListRow
              key={meetup.id}
              title={meetup.title}
              subtitle={formatMeetupTime(meetup.starts_at)}
              onPress={() => {
                setMeetsOpen(false);
                router.push(`/meetups/${meetup.id}`);
              }}
            />
          ))
        )}
        <Button
          label={t('mapActions.allMeetups')}
          variant="ghost"
          size="sm"
          onPress={() => {
            setMeetsOpen(false);
            router.push('/meetups');
          }}
        />
      </Popover>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    left: MapControl.edge,
    right: MapControl.edge,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: MapControl.gap },
  status: { paddingHorizontal: Spacing.one },
});
