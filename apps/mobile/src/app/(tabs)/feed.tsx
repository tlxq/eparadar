import { useMemo, useRef, useState } from 'react';
import { router } from 'expo-router';
import { FlatList, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chip } from '@/components/chip';
import { BrandRefreshControl } from '@/components/brand-refresh-control';
import { Loader } from '@/components/loader';
import { EmptyState } from '@/components/empty-state';
import { Fab } from '@/components/fab';
import { ScreenBackground } from '@/components/screen-background';
import { ScreenHeader } from '@/components/screen-header';
import { Skeleton } from '@/components/skeleton';
import { loadError, t } from '@/i18n';
import { Radius, Spacing } from '@/constants/theme';
import { useTabContentStyle } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';
import { fetchPosts, type Post } from '@/features/feed/api';
import { queryKeys } from '@/lib/query-keys';
import { useFriendLocations } from '@/features/map/hooks';
import { ErrorState } from '@/components/error-state';
import { useQueryErrorToast } from '@/hooks/use-query-error-toast';
import { useNewPostsPill } from '@/features/feed/hooks';
import { PostItem } from '@/features/feed/components/post-item';
import { PostActionsSheet } from '@/features/feed/components/post-actions-sheet';
import { OnMapRow } from '@/features/feed/components/on-map-row';
import { useFriends } from '@/features/friends/hooks';
import { usePostPages } from '@/hooks/use-post-pages';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
function FeedSkeleton() {
  return (
    <View style={styles.skeleton}>
      {[0, 1].map((key) => (
        <View key={key} style={styles.skeletonPost}>
          <View style={styles.postHeader}>
            <Skeleton width={40} height={40} radius={20} />
            <View style={styles.skeletonLines}>
              <Skeleton width="45%" />
              <Skeleton width="30%" />
            </View>
          </View>
          <Skeleton width="85%" />
          <Skeleton height={220} radius={Radius.lg} />
        </View>
      ))}
    </View>
  );
}

const ON_WEB = Platform.OS === 'web';

export default function FeedScreen() {
  const theme = useTheme();
  const contentStyle = useTabContentStyle({ fab: true });
  const [selected, setSelected] = useState<Post | null>(null);
  const { data, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    usePostPages(queryKeys.posts(), (page) => fetchPosts(page));
  const posts = useMemo(() => data?.pages.flat() ?? [], [data]);

  const { data: friendLocations } = useFriendLocations();
  const { data: friends, isLoading: friendsLoading } = useFriends();
  const hasFriends = (friends?.length ?? 0) > 0;

  const pull = usePullRefresh(refetch);
  const listRef = useRef<FlatList<Post>>(null);
  const newPosts = useNewPostsPill(posts);

  function showNewPosts() {
    newPosts.clear();
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
    refetch();
  }

  useQueryErrorToast(isError && posts.length > 0, t('feed.loadFailed'), refetch);

  const onMap = friendLocations ?? [];

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <FlatList
          ref={listRef}
          data={posts}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) fetchNextPage();
          }}
          ListFooterComponent={
            isFetchingNextPage ? (
              <Loader
                label={t('feed.loadingMore')}
                color={theme.textSecondary}
                style={styles.footerSpinner}
              />
            ) : undefined
          }
          onEndReachedThreshold={0.5}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <PostItem post={item} onMore={() => setSelected(item)} />}
          contentContainerStyle={contentStyle}
          refreshControl={
            <BrandRefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} />
          }
          ListHeaderComponent={
            <>
              <ScreenHeader root title={t('feed.title')} />
              <View style={styles.headerBlock}>
                <OnMapRow friends={onMap} evening={hasFriends && !ON_WEB} />
              </View>
            </>
          }
          ListEmptyComponent={
            isLoading || friendsLoading ? (
              <FeedSkeleton />
            ) : isError ? (
              <ErrorState message={loadError('feed')} onRetry={refetch} />
            ) : !hasFriends ? (
              <EmptyState
                icon="users"
                title={t('feed.noFriendsTitle')}
                message={t('feed.noFriendsMessage')}
                action={
                  ON_WEB
                    ? undefined
                    : {
                        label: t('words.addFriend'),
                        icon: 'user-plus',
                        onPress: () => router.push('/friends/add'),
                      }
                }
              />
            ) : (
              <EmptyState
                icon="newspaper"
                title={t('feed.emptyTitle')}
                message={t('feed.emptyMessage')}
                action={
                  ON_WEB
                    ? undefined
                    : {
                        label: t('words.postSomething'),
                        icon: 'pencil-simple',
                        onPress: () => router.push('/post/new'),
                      }
                }
              />
            )
          }
        />
        {newPosts.count > 0 ? (
          <View style={styles.pill} pointerEvents="box-none">
            <Chip selected label={t('feed.newPosts')} onPress={showNewPosts} />
          </View>
        ) : null}
      </SafeAreaView>
      <PostActionsSheet post={selected} onClose={() => setSelected(null)} />
      {ON_WEB ? null : (
        <Fab
          icon="pencil-simple"
          accessibilityLabel={t('words.newPost')}
          onPress={() => router.push('/post/new')}
        />
      )}
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  pill: { position: 'absolute', top: Spacing.two, left: 0, right: 0, alignItems: 'center' },
  headerBlock: { paddingHorizontal: Spacing.three },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  skeleton: { paddingHorizontal: Spacing.three, gap: Spacing.five, paddingTop: Spacing.two },
  skeletonPost: { gap: Spacing.three },
  skeletonLines: { flex: 1, gap: Spacing.two },
  footerSpinner: { paddingVertical: Spacing.four },
});
