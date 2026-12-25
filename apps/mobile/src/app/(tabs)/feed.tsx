import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { router, useNavigation, useScrollToTop } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chip } from '@/components/chip';
import { IconButton } from '@/components/icon-button';
import { BrandRefreshControl } from '@/components/brand-refresh-control';
import { Loader } from '@/components/loader';
import { EmptyState } from '@/components/empty-state';
import { Fab } from '@/components/fab';
import { ScreenBackground } from '@/components/screen-background';
import { ScreenHeader, ScreenHeaderSpacer } from '@/components/screen-header';
import { Skeleton } from '@/components/skeleton';
import { loadError, t } from '@/i18n';
import { Radius, Spacing } from '@/constants/theme';
import { useTabContentStyle } from '@/hooks/use-tab-bar-inset';
import { fetchPosts, type Post } from '@/features/feed/api';
import { queryKeys } from '@/lib/query-keys';
import { useFriendLocations } from '@/features/map/hooks';
import { ErrorState } from '@/components/error-state';
import { useQueryErrorToast } from '@/hooks/use-query-error-toast';
import { useHasNewNotifications } from '@/features/notifications/hooks';
import { useNewPostsPill } from '@/features/feed/hooks';
import { PostItem } from '@/features/feed/components/post-item';
import { PostActionsSheet } from '@/features/feed/components/post-actions-sheet';
import { OnMapRow } from '@/features/feed/components/on-map-row';
import { useFriends } from '@/features/friends/hooks';
import { usePostPages } from '@/features/feed/use-post-pages';
import { useCollapsingHeader } from '@/hooks/use-collapsing-header';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { ON_WEB } from '@/lib/platform';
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

export default function FeedScreen() {
  const contentStyle = useTabContentStyle({ fab: true });
  const [selected, setSelected] = useState<Post | null>(null);
  const {
    data,
    isLoading,
    isError,
    isFetching,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = usePostPages(queryKeys.posts(), (page) => fetchPosts(page));
  const posts = useMemo(() => data?.pages.flat() ?? [], [data]);

  const { data: friendLocations } = useFriendLocations();
  const { data: friends, isLoading: friendsLoading } = useFriends();
  const hasFriends = (friends?.length ?? 0) > 0;

  const pull = usePullRefresh(refetch);
  const { refreshing } = pull;
  const listRef = useRef<FlatList<Post>>(null);
  const newPosts = useNewPostsPill(posts);
  const header = useCollapsingHeader();
  const hasNewNotifications = useHasNewNotifications();
  const navigation = useNavigation();
  const { count: newPostCount, clear: clearNewPosts } = newPosts;
  useScrollToTop(listRef);

  const loadNewPosts = useCallback(() => {
    clearNewPosts();
    if (!refreshing && !isFetching) refetch();
  }, [clearNewPosts, refreshing, isFetching, refetch]);

  useEffect(
    () =>
      navigation.addListener('tabPress' as never, () => {
        if (newPostCount > 0 && navigation.isFocused()) loadNewPosts();
      }),
    [navigation, newPostCount, loadNewPosts],
  );

  function showNewPosts() {
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
    loadNewPosts();
  }

  useQueryErrorToast(isError && posts.length > 0, t('feed.loadFailed'), refetch);

  const onMap = friendLocations ?? [];

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.listArea}>
          <Animated.FlatList
            ref={listRef}
            onScroll={header.onScroll}
            scrollEventThrottle={16}
            data={posts}
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage) fetchNextPage();
            }}
            ListFooterComponent={
              isFetchingNextPage ? (
                <Loader label={t('feed.loadingMore')} style={styles.footerSpinner} />
              ) : undefined
            }
            onEndReachedThreshold={0.5}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <PostItem post={item} onMore={() => setSelected(item)} />}
            contentContainerStyle={contentStyle}
            refreshControl={
              <BrandRefreshControl
                headerHeight={header.height}
                refreshing={pull.refreshing}
                onRefresh={pull.onRefresh}
              />
            }
            ListHeaderComponent={
              <>
                <ScreenHeaderSpacer title={t('feed.title')} height={header.height} />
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
                  action={{
                    label: t('words.postSomething'),
                    icon: 'pencil-simple',
                    onPress: () => router.push('/post/new'),
                  }}
                />
              )
            }
          />
          <ScreenHeader
            root
            title={t('feed.title')}
            scrollY={header.scrollY}
            onHeight={header.setHeight}
            actions={
              <IconButton
                icon="bell"
                testID="notifications-bell"
                dot={hasNewNotifications}
                accessibilityLabel={
                  hasNewNotifications ? t('notifications.bellNew') : t('notifications.bell')
                }
                onPress={() => router.push('/notifications')}
              />
            }
          />
        </View>
        {newPosts.count > 0 ? (
          <View style={styles.pill} pointerEvents="box-none">
            <Chip selected label={t('feed.newPosts')} onPress={showNewPosts} />
          </View>
        ) : null}
      </SafeAreaView>
      <PostActionsSheet post={selected} onClose={() => setSelected(null)} />
      <Fab
        icon="pencil-simple"
        accessibilityLabel={t('words.newPost')}
        onPress={() => router.push('/post/new')}
      />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  listArea: { flex: 1 },
  pill: { position: 'absolute', top: Spacing.two, left: 0, right: 0, alignItems: 'center' },
  headerBlock: { paddingHorizontal: Spacing.three },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  skeleton: { paddingHorizontal: Spacing.three, gap: Spacing.five, paddingTop: Spacing.two },
  skeletonPost: { gap: Spacing.three },
  skeletonLines: { flex: 1, gap: Spacing.two },
  footerSpinner: { alignSelf: 'center', paddingVertical: Spacing.four },
});
