import { Platform } from 'react-native';
import * as Calendar from 'expo-calendar/legacy';

import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { HOUR_MS } from '@/lib/time';
import { showToast } from '@/store/toast';
import { MEETUP_LIVE_HOURS } from '@/features/meetups/time';

type CalendarMeetup = { title: string; starts_at: string; lat: number; lng: number };

const FIRST_IOS_WITHOUT_PERMISSION = 17;

async function allowed() {
  if (Platform.OS !== 'ios' || Number(Platform.Version) >= FIRST_IOS_WITHOUT_PERMISSION) {
    return true;
  }
  const { granted } = await Calendar.requestCalendarPermissionsAsync();
  return granted;
}

export function AddToCalendarRow({ meetup }: { meetup: CalendarMeetup }) {
  const theme = useTheme();

  async function add() {
    try {
      if (!(await allowed())) {
        showToast({ tone: 'error', message: t('meetupCalendar.denied') });
        return;
      }
      const startDate = new Date(meetup.starts_at);
      await Calendar.createEventInCalendarAsync({
        title: meetup.title,
        startDate,
        endDate: new Date(startDate.getTime() + MEETUP_LIVE_HOURS * HOUR_MS),
        location: `${meetup.lat}, ${meetup.lng}`,
      });
    } catch {
      showToast({ tone: 'error', message: t('meetupCalendar.failed') });
    }
  }

  return (
    <ListRow
      title={t('meetupCalendar.add')}
      leading={<Icon name="calendar-dots" size={24} color={theme.textSecondary} />}
      onPress={add}
    />
  );
}
