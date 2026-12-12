import { ScrollView, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { SectionLabel } from '@/components/section-label';
import { Sheet } from '@/components/sheet';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { meetupVibe } from '@/features/map/map-icons';
import type { Meetup } from '@/features/meetups/api';
import { groupHang } from '@/features/meetups/hang-groups';
import { HangRow } from '@/features/meetups/hang-row';
import { useMeetups, useMyMeetupInvites } from '@/features/meetups/hooks';
import { formatMeetupTime } from '@/features/meetups/time';
import { useUserId } from '@/hooks/use-user-id';
import { loadError, t } from '@/i18n';

type HangSheetProps = {
  visible: boolean;
  onClose: () => void;
  onPick: (meetup: Meetup) => void;
};

function Group({
  title,
  items,
  onPick,
}: {
  title: string;
  items: Meetup[];
  onPick: (meetup: Meetup) => void;
}) {
  if (!items.length) return null;
  return (
    <View>
      <SectionLabel>{title}</SectionLabel>
      {items.map((m) => {
        const vibe = meetupVibe(m.vibe);
        return (
          <HangRow
            key={m.id}
            title={m.title}
            subtitle={`${vibe.label} · ${formatMeetupTime(m.starts_at)}`}
            icon={vibe.icon}
            trailing={m.interest_count > 0 ? t('meetup.interested', { n: m.interest_count }) : null}
            onPress={() => onPick(m)}
          />
        );
      })}
    </View>
  );
}

export function HangSheet({ visible, onClose, onPick }: HangSheetProps) {
  const userId = useUserId();
  const { data: meetups, isPending, isError, refetch } = useMeetups();
  const { data: invites } = useMyMeetupInvites(userId);
  const groups = groupHang(meetups, invites);
  const empty = !groups.invited.length && !groups.tonight.length && !groups.later.length;

  return (
    <Sheet visible={visible} onClose={onClose} style={styles.panel}>
      <ThemedText type="title" accessibilityRole="header">
        {t('meetupList.title')}
      </ThemedText>
      {isPending ? (
        <Skeleton height={64} />
      ) : isError && !meetups ? (
        <ErrorState message={loadError('meetups')} onRetry={refetch} />
      ) : empty ? (
        <EmptyState
          icon="calendar-blank"
          title={t('meetupList.emptyTitle')}
          message={t('meetupList.emptyMessage')}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Group title={t('meetupList.invited')} items={groups.invited} onPick={onPick} />
          <Group title={t('meetupList.tonight')} items={groups.tonight} onPick={onPick} />
          <Group title={t('meetupList.later')} items={groups.later} onPick={onPick} />
        </ScrollView>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  panel: { maxHeight: '75%' },
  content: { gap: Spacing.two, paddingBottom: Spacing.two },
});
