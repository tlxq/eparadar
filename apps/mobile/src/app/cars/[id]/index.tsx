import { useMemo, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View, type HostInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/components/icon';

import { BrandRefreshControl } from '@/components/brand-refresh-control';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { DropdownButton, type MenuItem } from '@/components/dropdown-menu';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { ScreenHeader } from '@/components/screen-header';
import { ScreenBackground } from '@/components/screen-background';
import { SectionLabel } from '@/components/section-label';
import { Skeleton } from '@/components/skeleton';
import { Tappable } from '@/components/tappable';
import { ThemedText } from '@/components/themed-text';
import { loadError, t } from '@/i18n';
import { Radius, Spacing } from '@/constants/theme';
import { PostActionsSheet } from '@/features/feed/components/post-actions-sheet';
import { PostItem } from '@/features/feed/components/post-item';
import { useModerationItems } from '@/features/moderation/use-moderation-items';
import { carName } from '@/features/cars/car-name';
import { useCar, useCarPosts, useIsFriend } from '@/features/profile/hooks';
import { usePersonProfile } from '@/hooks/use-profile';
import { useCarPhotoUrl } from '@/hooks/use-car-photo-url';
import { useHeaderReveal } from '@/hooks/use-header-reveal';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useTheme } from '@/hooks/use-theme';
import { useUserId } from '@/hooks/use-user-id';
import { deleteCar } from '@/features/cars/api';
import { type Post } from '@/features/feed/api';
import { confirmDestructive } from '@/lib/confirm';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { openProfile } from '@/store/person-sheet';
import { showToast } from '@/store/toast';
import { storagePathFromPublicUrl } from '@/lib/storage';
import { ImageViewer, useImageViewer } from '@/components/image-viewer';
import { Photo } from '@/components/photo';

const TITLE_REVEAL_Y = 300;

export default function CarScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const reveal = useHeaderReveal(TITLE_REVEAL_Y);
  const userId = useUserId();
  const queryClient = useQueryClient();
  const moderationItems = useModerationItems();
  const carQuery = useCar(id);
  const car = carQuery.data;
  const photoUrl = useCarPhotoUrl(car?.photo_url);
  const photoPath = storagePathFromPublicUrl('car-photos', car?.photo_url ?? null);
  const viewer = useImageViewer();
  const photoRef = useRef<HostInstance>(null);
  const ownerId = car?.owner_id;
  const isOwner = !!car && car.owner_id === userId;
  const { isFriend } = useIsFriend(ownerId);
  const canSeePosts = isOwner || isFriend;
  const ownerQuery = usePersonProfile(ownerId);
  const owner = ownerQuery.data;
  const postsQuery = useCarPosts(id, canSeePosts);
  const posts = useMemo(() => postsQuery.data?.pages.flat() ?? [], [postsQuery.data]);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const pull = usePullRefresh(() =>
    Promise.all([carQuery.refetch(), ownerQuery.refetch(), postsQuery.refetch()]),
  );

  const name = car ? carName(car) : '';
  const ownerName = owner?.display_name ?? '';

  async function handleDelete() {
    if (!car) return;
    const ok = await confirmDestructive({
      title: t('car.deleteTitle', { name }),
      message: t('car.deleteMessage'),
      confirmLabel: t('common.delete'),
    });
    if (!ok) return;
    try {
      await deleteCar(car);
      queryClient.invalidateQueries({ queryKey: queryKeys.allCars() });
      queryClient.invalidateQueries({ queryKey: queryKeys.posts() });
      queryClient.invalidateQueries({ queryKey: queryKeys.friendLocations(userId) });
      showToast({ message: t('car.deleted') });
      router.back();
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
    }
  }

  const menu: MenuItem[] = !car
    ? []
    : isOwner
      ? [
          {
            label: t('car.delete'),
            icon: 'trash',
            destructive: true,
            onPress: handleDelete,
          },
        ]
      : [
          ...moderationItems({
            report: { type: 'profile', id: car.owner_id, userId: car.owner_id, name: ownerName },
            disabled: !owner,
            onBlocked: () => router.back(),
          }),
        ];

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader
          title={name || t('words.vehicle')}
          titleVisible={reveal.revealed}
          actions={
            menu.length > 0 ? (
              <DropdownButton items={menu} accessibilityLabel={t('common.moreFor', { name })} />
            ) : null
          }
        />
        {carQuery.isLoading ? (
          <View style={styles.padded}>
            <Skeleton width="100%" height={260} radius={Radius.lg} />
            <Skeleton width={180} height={22} />
            <Skeleton width="100%" height={120} radius={Radius.lg} />
          </View>
        ) : carQuery.isError ? (
          <ErrorState message={loadError('vehicle')} onRetry={carQuery.refetch} />
        ) : !car ? (
          <EmptyState
            icon="car-profile"
            title={t('car.goneTitle')}
            message={t('car.goneMessage')}
          />
        ) : (
          <ScrollView
            onScroll={reveal.onScroll}
            scrollEventThrottle={reveal.scrollEventThrottle}
            contentContainerStyle={styles.scroll}
            refreshControl={
              <BrandRefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} />
            }
          >
            <View style={styles.padded}>
              {photoUrl ? (
                <Tappable
                  ref={photoRef}
                  accessibilityRole="imagebutton"
                  accessibilityLabel={t('car.photoOf', { name })}
                  onPress={() =>
                    viewer.show(
                      [
                        {
                          id: car.id,
                          url: photoUrl,
                          cacheKey: photoPath,
                          label: t('car.photoOf', { name }),
                        },
                      ],
                      0,
                      photoRef,
                      Radius.xl,
                    )
                  }
                  style={[styles.photo, { backgroundColor: theme.backgroundElement }]}
                >
                  <Photo url={photoUrl} cacheKey={photoPath} style={StyleSheet.absoluteFill} />
                </Tappable>
              ) : (
                <View style={[styles.photo, { backgroundColor: theme.backgroundElement }]}>
                  <Icon name="car-profile" size={24} color={theme.textSecondary} />
                </View>
              )}
              <View style={styles.titleBlock}>
                <ThemedText type="title">{name}</ThemedText>
              </View>
              <View style={[styles.details, { backgroundColor: theme.backgroundElement }]}>
                <Detail label={t('car.make')} value={car.make ?? '–'} />
                <Detail label={t('car.model')} value={car.model ?? '–'} />
                <Detail label={t('car.year')} value={car.year ? String(car.year) : '–'} last />
              </View>
              {isOwner ? (
                <Button
                  label={t('car.edit')}
                  icon="pencil-simple"
                  variant="secondary"
                  onPress={() =>
                    router.push({ pathname: '/cars/[id]/edit', params: { id: car.id } })
                  }
                />
              ) : (
                <Tappable
                  accessibilityLabel={t('car.showOwner', { name: ownerName })}
                  disabled={!owner}
                  onPress={() => openProfile(car.owner_id)}
                  style={[styles.ownerRow, { backgroundColor: theme.backgroundElement }]}
                >
                  {owner ? (
                    <Avatar name={ownerName} avatarPath={owner.avatar_url} size={40} />
                  ) : (
                    <Skeleton width={40} height={40} radius={20} />
                  )}
                  <View style={styles.flex}>
                    <ThemedText type="caption" themeColor="textSecondary">
                      {t('car.owner')}
                    </ThemedText>
                    <ThemedText type="headline" numberOfLines={1}>
                      {ownerName}
                    </ThemedText>
                  </View>
                  <Icon name="caret-right" size={20} color={theme.textSecondary} />
                </Tappable>
              )}
              <View style={styles.sectionHeader}>
                <SectionLabel>{t('car.buildLog')}</SectionLabel>
                {isOwner ? (
                  <Button
                    label={t('words.publishPost')}
                    icon="pencil-simple"
                    size="sm"
                    variant="ghost"
                    onPress={() =>
                      router.push({ pathname: '/post/new', params: { carId: car.id } })
                    }
                  />
                ) : null}
              </View>
            </View>
            {!canSeePosts ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
                {t('car.befriendToSee', { owner: ownerName || t('car.theOwner'), name })}
              </ThemedText>
            ) : postsQuery.isLoading ? (
              <View style={styles.padded}>
                <Skeleton width="100%" height={96} radius={Radius.lg} />
                <Skeleton width="100%" height={96} radius={Radius.lg} />
              </View>
            ) : postsQuery.isError && posts.length === 0 ? (
              <ErrorState message={loadError('posts')} onRetry={postsQuery.refetch} />
            ) : posts.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
                {isOwner ? t('car.noPostsMine', { name }) : t('car.noPosts', { name })}
              </ThemedText>
            ) : (
              <>
                {posts.map((post) => (
                  <PostItem key={post.id} post={post} onMore={() => setSelectedPost(post)} />
                ))}
                {postsQuery.hasNextPage ? (
                  <View style={styles.padded}>
                    <Button
                      label={t('person.showMore')}
                      variant="secondary"
                      loading={postsQuery.isFetchingNextPage}
                      onPress={() => postsQuery.fetchNextPage()}
                    />
                  </View>
                ) : null}
              </>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
      <PostActionsSheet post={selectedPost} onClose={() => setSelectedPost(null)} />
      <ImageViewer state={viewer.state} onClose={viewer.close} />
    </ScreenBackground>
  );
}

type DetailProps = { label: string; value: string; last?: boolean };

function Detail({ label, value, last }: DetailProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.detail,
        !last && {
          borderBottomColor: theme.separator,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
      ]}
    >
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <View style={styles.detailValue}>
        <ThemedText type="smallBold">{value}</ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingBottom: Spacing.six },
  padded: { paddingHorizontal: Spacing.three, gap: Spacing.three },
  flex: { flex: 1 },
  photo: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.5,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  titleBlock: { gap: Spacing.half },
  details: { borderRadius: Radius.lg, paddingHorizontal: Spacing.three },
  detail: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.twoHalf,
  },
  detailValue: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.two,
  },
  note: { paddingHorizontal: Spacing.three },
});
