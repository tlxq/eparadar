import { useLocalSearchParams } from 'expo-router';

import { t } from '@/i18n';
import { useCreateMeetup } from '@/features/meetups/hooks';
import { MEETUP_VIBES, type MeetupVibe } from '@/features/map/map-icons';
import { MeetupForm } from '@/features/meetups/meetup-form';
import { useUserId } from '@/hooks/use-user-id';
import { showToast } from '@/store/toast';

export default function CreateMeetupScreen() {
  const userId = useUserId();
  const { lat, lng, vibe } = useLocalSearchParams<{ lat: string; lng: string; vibe?: string }>();
  const initialVibe = MEETUP_VIBES.find((item) => item.key === vibe)?.key as MeetupVibe | undefined;
  const createMeetup = useCreateMeetup();

  return (
    <MeetupForm
      heading={t('meetupForm.newTitle')}
      submitLabel={t('meetupForm.create')}
      pending={createMeetup.isPending}
      initialVibe={initialVibe}
      onSubmit={async (values) => {
        if (!userId) return false;
        if (!lat || !lng) {
          showToast({ tone: 'error', message: t('meetupForm.pickPlaceFirst') });
          return false;
        }
        try {
          await createMeetup.mutateAsync({
            creatorId: userId,
            title: values.title,
            vibe: values.vibe,
            description: values.description,
            lat: parseFloat(lat),
            lng: parseFloat(lng),
            startsAt: values.startsAt.toISOString(),
          });
          return true;
        } catch {
          return false;
        }
      }}
    />
  );
}
