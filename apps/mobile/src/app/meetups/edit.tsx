import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { ModalHeader } from '@/components/modal-header';
import { ScreenBackground } from '@/components/screen-background';
import { Skeleton } from '@/components/skeleton';
import { loadError, t } from '@/i18n';
import { Radius, Spacing } from '@/constants/theme';
import { meetupVibe } from '@/features/map/map-icons';
import { fetchMeetupDetail, updateMeetup } from '@/features/meetups/api';
import { MeetupForm } from '@/features/meetups/meetup-form';
import { useUserId } from '@/hooks/use-user-id';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { showToast } from '@/store/toast';

export default function EditMeetupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const {
    data: meetup,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.meetupDetail(id),
    queryFn: () => fetchMeetupDetail(id!, userId!),
    enabled: !!id && !!userId,
  });
  const [saving, setSaving] = useState(false);

  if (isError && !meetup) {
    return (
      <ScreenBackground style={styles.container}>
        <SafeAreaView style={styles.container}>
          <ModalHeader title={t('meetupForm.editTitle')} />
          <View style={styles.center}>
            <ErrorState message={loadError('meetup')} onRetry={refetch} />
          </View>
        </SafeAreaView>
      </ScreenBackground>
    );
  }

  if (meetup === null) {
    return (
      <ScreenBackground style={styles.container}>
        <SafeAreaView style={styles.container}>
          <ModalHeader title={t('meetupForm.editTitle')} />
          <View style={styles.center}>
            <EmptyState
              icon="eye-slash"
              title={t('meetupCard.goneTitle')}
              message={t('meetupCard.goneMessage')}
            />
          </View>
        </SafeAreaView>
      </ScreenBackground>
    );
  }

  if (isLoading || !meetup || !id) {
    return (
      <ScreenBackground style={styles.container}>
        <SafeAreaView style={styles.container}>
          <ModalHeader title={t('meetupForm.editTitle')} />
          <View style={styles.skeletons}>
            <Skeleton height={64} radius={Radius.lg} />
            <Skeleton height={48} radius={Radius.md} />
            <Skeleton width="60%" />
          </View>
        </SafeAreaView>
      </ScreenBackground>
    );
  }

  return (
    <MeetupForm
      heading={t('meetupForm.editTitle')}
      submitLabel={t('common.save')}
      pending={saving}
      initial={{
        vibe: meetupVibe(meetup.vibe).key,
        title: meetup.title,
        description: meetup.description ?? '',
        startsAt: new Date(meetup.starts_at),
      }}
      onMove={() => router.navigate({ pathname: '/karta', params: { move: id } })}
      onSubmit={async (values) => {
        setSaving(true);
        try {
          await updateMeetup(id, {
            title: values.title,
            vibe: values.vibe,
            description: values.description,
            startsAt: values.startsAt.toISOString(),
          });
          queryClient.invalidateQueries({ queryKey: queryKeys.meetups() });
          queryClient.invalidateQueries({ queryKey: queryKeys.meetupDetail(id) });
          showToast({ tone: 'success', message: t('meetupForm.updated') });
          return true;
        } catch (error) {
          showToast({ tone: 'error', message: getErrorMessage(error) });
          return false;
        } finally {
          setSaving(false);
        }
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center' },
  skeletons: { padding: Spacing.three, gap: Spacing.three },
});
