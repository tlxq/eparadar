import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { Icon } from '@/components/icon';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';

import { Skeleton } from '@/components/skeleton';
import { Tappable } from '@/components/tappable';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Radius, Spacing } from '@/constants/theme';
import { replyAccessibility } from '@/features/chat/reply';
import { meetupVibe } from '@/features/map/map-icons';
import { fetchSharedMeetup } from '@/features/meetups/api';
import { formatMeetupTime } from '@/features/meetups/time';
import { useTheme } from '@/hooks/use-theme';
import { queryKeys } from '@/lib/query-keys';

const CARD_WIDTH = 240;

type MeetupCardProps = {
  meetupId: string;
  onLongPress: () => void;
  onReply?: () => void;
};

export function MeetupCard({ meetupId, onLongPress, onReply }: MeetupCardProps) {
  const theme = useTheme();
  const { data: meetup, isLoading } = useQuery({
    queryKey: queryKeys.sharedMeetup(meetupId),
    queryFn: () => fetchSharedMeetup(meetupId),
  });

  if (isLoading) return <Skeleton width={CARD_WIDTH} height={64} radius={Radius.lg} />;

  return (
    <Tappable
      accessibilityLabel={
        meetup ? t('meetupCard.open', { title: meetup.title }) : t('meetupCard.cantOpen')
      }
      disabled={!meetup}
      onPress={() => meetup && router.push(`/meetups/${meetup.id}`)}
      onLongPress={onLongPress}
      {...replyAccessibility(onReply)}
      style={[
        styles.card,
        { backgroundColor: theme.backgroundElement, borderColor: theme.separator },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: theme.backgroundSelected }]}>
        {meetup ? (
          <SvgXml xml={meetupVibe(meetup.vibe).icon} width={28} height={28} />
        ) : (
          <Icon name="calendar-blank" size={24} color={theme.textSecondary} />
        )}
      </View>
      <View style={styles.text}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {meetup ? meetup.title : t('meetupCard.goneTitle')}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
          {meetup ? formatMeetupTime(meetup.starts_at) : t('meetupCard.goneMessage')}
        </ThemedText>
      </View>
      {meetup ? <Icon name="caret-right" size={20} color={theme.textSecondary} /> : null}
    </Tappable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  icon: {
    width: Spacing.fiveHalf,
    height: Spacing.fiveHalf,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: Spacing.half },
});
