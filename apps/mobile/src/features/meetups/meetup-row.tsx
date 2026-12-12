import { meetupVibe } from '@/features/map/map-icons';
import { type Meetup } from '@/features/meetups/api';
import { HangRow } from '@/features/meetups/hang-row';
import { formatMeetupTime } from '@/features/meetups/time';
import { t } from '@/i18n';

export function MeetupRow({ meetup, onPress }: { meetup: Meetup; onPress: () => void }) {
  const vibe = meetupVibe(meetup.vibe);
  return (
    <HangRow
      title={meetup.title}
      subtitle={`${vibe.label} · ${formatMeetupTime(meetup.starts_at)}`}
      icon={vibe.icon}
      trailing={
        meetup.interest_count > 0 ? t('meetup.interested', { n: meetup.interest_count }) : null
      }
      onPress={onPress}
    />
  );
}
