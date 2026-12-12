import { useRef } from 'react';
import { router, useLocalSearchParams } from 'expo-router';

import { t } from '@/i18n';
import { useFriends } from '@/features/friends/hooks';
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
  const { data: friends } = useFriends();
  const createdId = useRef<string | null>(null);

  return (
    <MeetupForm
      heading={t('meetupForm.newTitle')}
      submitLabel={t('meetupForm.create')}
      pending={createMeetup.isPending}
      initialVibe={initialVibe}
      onSaved={() => {
        if (createdId.current && friends?.length) {
          router.replace({
            pathname: '/meetups/[id]',
            params: { id: createdId.current, invite: '1' },
          });
        } else {
          router.back();
        }
      }}
      onSubmit={async (values) => {
        if (!userId) return false;
        if (!lat || !lng) {
          showToast({ tone: 'error', message: t('meetupForm.pickPlaceFirst') });
          return false;
        }
        try {
          const created = await createMeetup.mutateAsync({
            creatorId: userId,
            title: values.title,
            vibe: values.vibe,
            description: values.description,
            lat: parseFloat(lat),
            lng: parseFloat(lng),
            startsAt: values.startsAt.toISOString(),
          });
          createdId.current = created.id;
          return true;
        } catch {
          return false;
        }
      }}
    />
  );
}
