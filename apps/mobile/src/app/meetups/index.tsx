import { FlatList, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, router } from 'expo-router';

import { BrandRefreshControl } from '@/components/brand-refresh-control';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { ScreenBackground } from '@/components/screen-background';
import { ScreenHeader } from '@/components/screen-header';
import { Skeleton } from '@/components/skeleton';
import { Spacing } from '@/constants/theme';
import { useMeetups } from '@/features/meetups/hooks';
import { MeetupRow } from '@/features/meetups/meetup-row';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { loadError, t } from '@/i18n';

function MeetupsSkeleton() {
  return (
    <View style={styles.skeleton}>
      {[0, 1, 2].map((key) => (
        <Skeleton key={key} height={64} />
      ))}
    </View>
  );
}

export default function MeetupsScreen() {
  if (Platform.OS !== 'web')
    return <Redirect href={{ pathname: '/karta', params: { hang: '1' } }} />;
  return <MeetupsList />;
}

function MeetupsList() {
  const { data, isLoading, isError, refetch } = useMeetups();
  const pull = usePullRefresh(refetch);

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top']}>
        <FlatList
          data={data ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <MeetupRow meetup={item} onPress={() => router.push(`/meetups/${item.id}`)} />
          )}
          contentContainerStyle={styles.content}
          refreshControl={
            <BrandRefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} />
          }
          ListHeaderComponent={
            <ScreenHeader root={Platform.OS === 'web'} title={t('meetupList.title')} />
          }
          ListEmptyComponent={
            isLoading ? (
              <MeetupsSkeleton />
            ) : isError ? (
              <ErrorState message={loadError('meetups')} onRetry={refetch} />
            ) : (
              <EmptyState
                icon="calendar-blank"
                title={t('meetupList.emptyTitle')}
                message={t('meetupList.emptyMessage')}
              />
            )
          }
        />
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: Spacing.five },
  skeleton: { paddingHorizontal: Spacing.three, gap: Spacing.three, paddingTop: Spacing.two },
});
