import { useRef } from 'react';
import { router, useScrollToTop } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandRefreshControl } from '@/components/brand-refresh-control';
import { EmptyState } from '@/components/empty-state';
import { IconButton } from '@/components/icon-button';
import { ScreenBackground } from '@/components/screen-background';
import { ScreenHeader, ScreenHeaderSpacer } from '@/components/screen-header';
import { SectionLabel } from '@/components/section-label';
import { loadError, t } from '@/i18n';
import { Spacing } from '@/constants/theme';
import { useFriendRequests, useFriends, useOutgoingRequests } from '@/features/friends/hooks';
import type { Friendship } from '@/features/friends/api';
import { sharePolareLink } from '@/features/friends/polare-link';
import { useProfile } from '@/hooks/use-profile';
import { ON_WEB } from '@/lib/platform';
import { useTabContentStyle } from '@/hooks/use-tab-bar-inset';
import { useUserId } from '@/hooks/use-user-id';
import { ErrorState } from '@/components/error-state';
import { useQueryErrorToast } from '@/hooks/use-query-error-toast';
import {
  FriendRow,
  FriendsSkeleton,
  OutgoingRequestRow,
  RequestRow,
} from '@/features/friends/components/friend-rows';
import { SuggestedPolare } from '@/features/friends/components/suggested-polare';
import { useCollapsingHeader } from '@/hooks/use-collapsing-header';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useWithoutPendingRemovals } from '@/store/pending-removals';

export default function FriendsScreen() {
  const userId = useUserId();
  const contentStyle = useTabContentStyle();
  const username = useProfile().data?.username;

  const { data: allFriends, isLoading: friendsLoading, isError, refetch } = useFriends();
  const friends = useWithoutPendingRemovals(allFriends);

  const requestsQuery = useFriendRequests();
  const requests = useWithoutPendingRemovals(requestsQuery.data);
  const loading = friendsLoading || requestsQuery.isLoading;

  const outgoingRequests = useWithoutPendingRemovals(useOutgoingRequests().data);

  const pull = usePullRefresh(refetch);
  const header = useCollapsingHeader();
  const listRef = useRef<FlatList<Friendship>>(null);
  useScrollToTop(listRef);

  useQueryErrorToast(isError && !!friends, t('friends.loadFailed'), refetch);

  const friendCount = friends?.length ?? 0;
  const hasRequests = (requests?.length ?? 0) + (outgoingRequests?.length ?? 0) > 0;

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.listArea}>
          <Animated.FlatList
            ref={listRef}
            onScroll={header.onScroll}
            scrollEventThrottle={16}
            data={loading ? [] : (friends ?? [])}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <FriendRow friendship={item} myUserId={userId!} />}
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
                <ScreenHeaderSpacer
                  title={t('words.friends')}
                  hasActions={!ON_WEB}
                  height={header.height}
                />
                {requestsQuery.isError && !requests ? (
                  <ErrorState
                    message={loadError('friendRequests')}
                    onRetry={requestsQuery.refetch}
                  />
                ) : null}
                {requests && requests.length > 0 ? (
                  <View style={styles.section}>
                    <SectionLabel style={styles.label}>
                      {t('friends.requests', { n: requests.length })}
                    </SectionLabel>
                    {requests.map((request) => (
                      <RequestRow key={request.id} request={request} />
                    ))}
                  </View>
                ) : null}
                {outgoingRequests && outgoingRequests.length > 0 ? (
                  <View style={styles.section}>
                    <SectionLabel style={styles.label}>{t('friends.outgoing')}</SectionLabel>
                    {outgoingRequests.map((request) => (
                      <OutgoingRequestRow key={request.id} request={request} myUserId={userId!} />
                    ))}
                  </View>
                ) : null}
                <SuggestedPolare />
                {friendCount > 0 ? (
                  <SectionLabel style={styles.label}>
                    {t('friends.yours', { n: friendCount })}
                  </SectionLabel>
                ) : null}
              </>
            }
            ListEmptyComponent={
              loading ? (
                <FriendsSkeleton />
              ) : isError ? (
                <ErrorState message={loadError('friends')} onRetry={refetch} />
              ) : hasRequests ? undefined : (
                <EmptyState
                  icon="users"
                  title={t('friends.emptyTitle')}
                  message={t(!ON_WEB ? 'friends.emptyMessage' : 'friends.emptyMessageWeb')}
                  action={
                    !ON_WEB
                      ? {
                          label: t('words.addFriend'),
                          icon: 'user-plus',
                          onPress: () => router.push('/friends/add'),
                        }
                      : undefined
                  }
                  secondaryAction={
                    !ON_WEB
                      ? {
                          label: t('addFriend.shareLink'),
                          onPress: () => username && void sharePolareLink(username),
                        }
                      : undefined
                  }
                />
              )
            }
          />
          <ScreenHeader
            root
            title={t('words.friends')}
            scrollY={header.scrollY}
            onHeight={header.setHeight}
            actions={
              !ON_WEB ? (
                <IconButton
                  icon="user-plus"
                  accessibilityLabel={t('words.addFriend')}
                  onPress={() => router.push('/friends/add')}
                />
              ) : undefined
            }
          />
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  listArea: { flex: 1 },
  section: { marginBottom: Spacing.three },
  label: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
});
