import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { Button } from '@/components/button';
import { GhostToggleIcon } from '@/components/ghost-toggle-icon';
import { ListRow } from '@/components/list-row';
import { MapButton } from '@/components/map-button';
import { Popover } from '@/components/popover';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { MapControl, Spacing } from '@/constants/theme';
import { MapLayersButton } from '@/features/map/components/map-layers-button';
import { useMeetups } from '@/features/meetups/hooks';
import { formatMeetupTime, meetupPhase } from '@/features/meetups/time';
import { Icon } from '@/components/icon';
import { useTheme } from '@/hooks/use-theme';
import { loadError, t } from '@/i18n';
import type { Visibility } from '@/lib/hide-timer';

type MapTopBarProps = {
  top: number;
  visibility: Visibility;
  meOpen: boolean;
  onMe: () => void;
};

const MEETUP_POPOVER_WIDTH = 248;
const MEETUP_LIMIT = 3;

export function MapTopBar({ top, visibility, meOpen, onMe }: MapTopBarProps) {
  const theme = useTheme();
  const { data: meetups, isLoading, isError } = useMeetups();
  const [meetsOpen, setMeetsOpen] = useState(false);

  const upcoming = (meetups ?? []).filter((meetup) => meetupPhase(meetup.starts_at) !== 'over');
  const popoverTop = top + MapControl.size + MapControl.gap;

  return (
    <>
      <View style={[styles.row, { top }]} pointerEvents="box-none">
        {visibility === 'unknown' ? (
          <MapButton
            accessibilityLabel={t('meMenu.youAreUnknown')}
            expanded={meOpen}
            onPress={onMe}
            testID="ghost-button-unknown"
          >
            <View testID="ghost-icon-unknown">
              <Icon name="question" size={24} color={theme.textSecondary} />
            </View>
          </MapButton>
        ) : (
          <MapButton
            accessibilityLabel={
              visibility === 'hidden' ? t('meMenu.youAreHidden') : t('meMenu.youAreVisible')
            }
            variant={visibility === 'hidden' ? 'selected' : 'surface'}
            expanded={meOpen}
            onPress={onMe}
            testID="ghost-button"
          >
            <GhostToggleIcon size={24} color={theme.text} on={visibility === 'hidden'} />
          </MapButton>
        )}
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
        visible={meetsOpen}
        onClose={() => setMeetsOpen(false)}
        top={popoverTop}
        side="right"
        offset={MapControl.edge}
        width={MEETUP_POPOVER_WIDTH}
        testID="meetups-popover"
      >
        {isError && !meetups ? (
          <ThemedText type="small" themeColor="textSecondary" style={styles.status}>
            {loadError('meetups')}
          </ThemedText>
        ) : isLoading ? (
          <Skeleton height={MapControl.size} />
        ) : upcoming.length === 0 ? (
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
