import { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandRefreshControl } from '@/components/brand-refresh-control';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Loader } from '@/components/loader';
import { ScreenBackground } from '@/components/screen-background';
import { ScreenHeader } from '@/components/screen-header';
import { SkeletonList } from '@/components/skeleton';
import { Spacing } from '@/constants/theme';
import { NotificationRow } from '@/features/notifications/components/notification-row';
import { useNewSinceOpened, useNotificationPages } from '@/features/notifications/hooks';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useQueryErrorToast } from '@/hooks/use-query-error-toast';
import { loadError, t } from '@/i18n';

export default function NotificationsScreen() {
  const {
    data,
    isPending,
    isSuccess,
    isError,
    fetchStatus,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useNotificationPages();
  const isNew = useNewSinceOpened(isSuccess);
  const pull = usePullRefresh(refetch);
  const items = useMemo(() => data?.pages.flat() ?? [], [data]);
  useQueryErrorToast(isError && items.length > 0, t('notificationSettings.loadError'), refetch);

  const waiting = isPending && fetchStatus === 'paused';

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <FlatList
          testID="notifications-list"
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <NotificationRow item={item} isNew={isNew(item)} />}
          contentContainerStyle={styles.content}
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) fetchNextPage();
          }}
          refreshControl={
            <BrandRefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} />
          }
          ListHeaderComponent={<ScreenHeader title={t('notifications.title')} />}
          ListFooterComponent={
            isFetchingNextPage ? (
              <Loader label={t('notifications.loadingMore')} style={styles.footer} />
            ) : undefined
          }
          ListEmptyComponent={
            waiting || (isError && items.length === 0) ? (
              <ErrorState message={loadError('notifications')} onRetry={refetch} />
            ) : isPending ? (
              <View style={styles.skeleton}>
                <SkeletonList rows={5} avatarSize={44} />
              </View>
            ) : (
              <EmptyState
                icon="bell"
                title={t('notifications.emptyTitle')}
                message={t('notifications.emptyMessage')}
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
  skeleton: { paddingTop: Spacing.two },
  footer: { alignSelf: 'center', paddingVertical: Spacing.four },
});
