import { useMemo, useRef, useState } from 'react';
import { router, useScrollToTop } from 'expo-router';
import { ScrollView, type ScrollViewInstance, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/components/icon';
import { BrandRefreshControl } from '@/components/brand-refresh-control';
import { Loader } from '@/components/loader';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { IconButton } from '@/components/icon-button';
import { ScreenBackground } from '@/components/screen-background';
import { ScreenHeader, ScreenHeaderSpacer } from '@/components/screen-header';
import { Skeleton } from '@/components/skeleton';
import { SectionLabel } from '@/components/section-label';
import { Tappable } from '@/components/tappable';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTabContentStyle } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';
import { useCollapsingHeader } from '@/hooks/use-collapsing-header';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { removeAvatar, removeAvatarFile, updateProfile } from '@/features/profile/api';
import { fetchProfile } from '@/lib/profile';
import { type Post } from '@/features/feed/api';
import { getErrorMessage } from '@/lib/errors';
import { uploadAvatar } from '@/lib/image-upload';
import { queryKeys } from '@/lib/query-keys';
import { showToast, showUndoToast } from '@/store/toast';
import { useMyCars, useMyPostCount, usePersonPosts } from '@/features/profile/hooks';
import { useProfile } from '@/hooks/use-profile';
import { PostItem } from '@/features/feed/components/post-item';
import { PostActionsSheet } from '@/features/feed/components/post-actions-sheet';
import { useFriends } from '@/features/friends/hooks';
import { sharePolareLink } from '@/features/friends/polare-link';
import { useUserId } from '@/hooks/use-user-id';
import { pickImage, type ImageSource } from '@/lib/pick-image';
import { ActionSheet } from '@/components/action-sheet';
import { photoRemoveAction, photoSourceActions } from '@/lib/photo-source';
import { openCar } from '@/store/person-sheet';
import {
  CAR_CARD_WIDTH,
  CarCard,
  EditProfileSheet,
  Stat,
} from '@/features/profile/components/profile-parts';
import { loadError, t } from '@/i18n';
const AVATAR_SIZE = 96;

export default function ProfileScreen() {
  const theme = useTheme();
  const contentStyle = useTabContentStyle();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarSheet, setAvatarSheet] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);
  const header = useCollapsingHeader();
  const offsets = useRef({ cars: 0, posts: 0 });

  const profileQuery = useProfile();
  const { data: profile, isLoading: profileLoading, isError: profileError } = profileQuery;

  const carsQuery = useMyCars();
  const { data: cars } = carsQuery;

  const friendsQuery = useFriends();
  const { data: friends } = friendsQuery;

  const postCountQuery = useMyPostCount();
  const { data: postCount } = postCountQuery;

  const myPosts = usePersonPosts(userId);
  const pull = usePullRefresh(() =>
    Promise.all([
      profileQuery.refetch(),
      carsQuery.refetch(),
      friendsQuery.refetch(),
      postCountQuery.refetch(),
      myPosts.refetch(),
    ]),
  );
  const posts = useMemo(() => myPosts.data?.pages.flat() ?? [], [myPosts.data]);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  function scrollTo(section: 'cars' | 'posts') {
    const top = section === 'posts' ? offsets.current.posts - header.height : offsets.current.cars;
    scrollRef.current?.scrollTo({ y: Math.max(0, top - Spacing.three) });
  }

  async function handlePickAvatar(source: ImageSource) {
    if (!userId || !profile) return;
    const uri = await pickImage({ aspect: [1, 1], source });
    if (!uri) return;

    setUploadingAvatar(true);
    let avatarPath: string | null = null;
    try {
      const previousPath = (await fetchProfile(userId))?.avatar_url ?? null;
      avatarPath = await uploadAvatar(userId, uri);
      await updateProfile({
        displayName: profile.display_name,
        bio: profile.bio,
        avatarPath,
      });
      avatarPath = null;
      await queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) });
      if (previousPath) {
        removeAvatarFile(previousPath).catch(() => undefined);
      }
    } catch (error) {
      if (avatarPath) removeAvatarFile(avatarPath).catch(() => undefined);
      showToast({
        tone: 'error',
        message: t('profile.avatarUploadError', { error: getErrorMessage(error) }),
      });
    } finally {
      setUploadingAvatar(false);
    }
  }

  function handleRemoveAvatar() {
    if (!userId || !profile) return;
    const avatarPath = profile.avatar_url;
    const key = queryKeys.profile(userId);
    queryClient.setQueryData<typeof profile>(key, (current) =>
      current ? { ...current, avatar_url: null } : current,
    );
    showUndoToast({
      message: t('profile.avatarRemoved'),
      onUndo: () => queryClient.invalidateQueries({ queryKey: key }),
      onCommit: async () => {
        try {
          await removeAvatar(userId, avatarPath);
        } catch (error) {
          showToast({ tone: 'error', message: getErrorMessage(error) });
        }
        queryClient.invalidateQueries({ queryKey: key });
      },
    });
  }

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.container}>
          <Animated.ScrollView
            ref={scrollRef}
            onScroll={header.onScroll}
            scrollEventThrottle={16}
            contentContainerStyle={contentStyle}
            refreshControl={
              <BrandRefreshControl
                headerHeight={header.height}
                refreshing={pull.refreshing}
                onRefresh={pull.onRefresh}
              />
            }
          >
            <ScreenHeaderSpacer title={t('profile.title')} hasActions height={header.height} />
            <View style={styles.padded}>
              <View style={styles.hero}>
                <Tappable
                  accessibilityLabel={t('profile.changeAvatar')}
                  onPress={() => setAvatarSheet(true)}
                  disabled={uploadingAvatar || !profile}
                >
                  <View style={styles.ring}>
                    {profile ? (
                      <Avatar
                        name={profile.display_name}
                        avatarPath={profile.avatar_url}
                        size={AVATAR_SIZE}
                      />
                    ) : profileError ? (
                      <View
                        style={[styles.avatarEmpty, { backgroundColor: theme.backgroundElement }]}
                      />
                    ) : (
                      <Skeleton width={AVATAR_SIZE} height={AVATAR_SIZE} radius={AVATAR_SIZE / 2} />
                    )}
                  </View>
                  <View
                    style={[
                      styles.avatarBadge,
                      { backgroundColor: theme.brand, borderColor: theme.background },
                    ]}
                  >
                    {uploadingAvatar ? (
                      <Loader size={16} />
                    ) : (
                      <Icon name="camera" size={16} color={theme.brandText} />
                    )}
                  </View>
                </Tappable>
                {profileError && !profile ? (
                  <View style={styles.heroError}>
                    <ThemedText style={styles.center}>{loadError('profile')}</ThemedText>
                    <Button
                      label={t('common.retry')}
                      icon="arrow-clockwise"
                      variant="secondary"
                      size="sm"
                      loading={profileQuery.isFetching}
                      onPress={() => profileQuery.refetch()}
                    />
                  </View>
                ) : profileLoading || !profile ? (
                  <View style={styles.heroSkeleton}>
                    <Skeleton width={160} height={22} />
                    <Skeleton width={100} />
                  </View>
                ) : (
                  <>
                    <ThemedText type="subtitle" style={styles.center}>
                      {profile.display_name}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      @{profile.username}
                    </ThemedText>
                    {profile.bio ? (
                      <ThemedText style={[styles.center, styles.bio]}>{profile.bio}</ThemedText>
                    ) : null}
                  </>
                )}
              </View>

              <View style={styles.stats}>
                <Stat
                  value={cars?.length}
                  label={(count: number) => t('counts.vehicles', { count })}
                  hint={t('profile.showsCars')}
                  onPress={() => scrollTo('cars')}
                />
                <Stat
                  value={friends?.length}
                  label={(count: number) => t('counts.friends', { count })}
                  hint={t('profile.opensFriends')}
                  onPress={() => router.navigate('/friends')}
                />
                <Stat
                  value={postCount}
                  label={(count: number) => t('counts.posts', { count })}
                  hint={t('profile.showsPosts')}
                  onPress={() => scrollTo('posts')}
                />
              </View>

              <Button
                label={t('profile.edit')}
                icon="pencil-simple"
                variant="secondary"
                disabled={!profile}
                onPress={() => setEditing(true)}
              />

              <View
                style={styles.sectionHeader}
                onLayout={(event) => {
                  offsets.current.cars = event.nativeEvent.layout.y;
                }}
              >
                <SectionLabel>{t('words.vehicles')}</SectionLabel>
                <Button
                  label={t('words.add')}
                  icon="plus"
                  size="sm"
                  variant="ghost"
                  onPress={() => router.push('/cars/new')}
                />
              </View>
            </View>

            {cars && cars.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.carRow}
              >
                {cars.map((car) => (
                  <CarCard key={car.id} car={car} onPress={() => openCar(car.id)} />
                ))}
              </ScrollView>
            ) : cars ? (
              <Tappable
                accessibilityLabel={t('profile.firstCar')}
                accessibilityHint={t('profile.firstCarHint')}
                onPress={() => router.push('/cars/new')}
                style={[styles.addCar, { borderColor: theme.border }]}
              >
                <Icon name="car-profile" size={24} color={theme.brandOnSurface} />
                <ThemedText type="smallBold">{t('profile.firstCar')}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary" style={styles.center}>
                  {t('profile.firstCarHint')}
                </ThemedText>
              </Tappable>
            ) : (
              <View style={styles.carRow}>
                <Skeleton width={CAR_CARD_WIDTH} height={CAR_CARD_WIDTH + 52} radius={Radius.lg} />
                <Skeleton width={CAR_CARD_WIDTH} height={CAR_CARD_WIDTH + 52} radius={Radius.lg} />
              </View>
            )}

            <View
              style={[styles.padded, styles.postsHeader]}
              onLayout={(event) => {
                offsets.current.posts = event.nativeEvent.layout.y;
              }}
            >
              <SectionLabel>{t('words.myPosts')}</SectionLabel>
            </View>
            {posts.map((post) => (
              <PostItem key={post.id} post={post} onMore={() => setSelectedPost(post)} />
            ))}
            {myPosts.hasNextPage ? (
              <View style={styles.padded}>
                <Button
                  label={t('person.showMore')}
                  variant="secondary"
                  loading={myPosts.isFetchingNextPage}
                  onPress={() => myPosts.fetchNextPage()}
                />
              </View>
            ) : null}
            {myPosts.data && posts.length === 0 ? (
              <ThemedText
                type="small"
                themeColor="textSecondary"
                style={[styles.padded, styles.noPosts]}
              >
                {t('profile.noPosts')}
              </ThemedText>
            ) : null}
          </Animated.ScrollView>
          <ScreenHeader
            root
            title={t('profile.title')}
            scrollY={header.scrollY}
            onHeight={header.setHeight}
            actions={
              <>
                {profile?.username ? (
                  <IconButton
                    icon="share-network"
                    accessibilityLabel={t('addFriend.shareLink')}
                    onPress={() => void sharePolareLink(profile.username)}
                  />
                ) : null}
                <IconButton
                  icon="gear"
                  accessibilityLabel={t('settings.title')}
                  onPress={() => router.push('/settings')}
                />
              </>
            }
          />
        </View>
      </SafeAreaView>
      <ActionSheet
        visible={avatarSheet}
        title={t('profile.avatar')}
        onClose={() => setAvatarSheet(false)}
        actions={[
          ...photoSourceActions(handlePickAvatar),
          ...(profile?.avatar_url ? [photoRemoveAction(handleRemoveAvatar)] : []),
        ]}
      />
      <PostActionsSheet post={selectedPost} onClose={() => setSelectedPost(null)} />
      {profile ? (
        <EditProfileSheet
          key={`${profile.id}:${editing}`}
          profile={profile}
          visible={editing}
          onClose={() => setEditing(false)}
        />
      ) : null}
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  padded: { paddingHorizontal: Spacing.three, gap: Spacing.three },
  hero: { alignItems: 'center', gap: Spacing.one },
  heroSkeleton: { alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.two },
  heroError: { alignItems: 'center', gap: Spacing.three, paddingTop: Spacing.two },
  avatarEmpty: { width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2 },
  ring: {
    marginBottom: Spacing.two,
  },
  avatarBadge: {
    position: 'absolute',
    right: Spacing.half,
    bottom: Spacing.two + Spacing.half,
    width: 32,
    height: 32,
    borderRadius: Radius.pill,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
  bio: { maxWidth: 320, marginTop: Spacing.one },
  stats: { flexDirection: 'row', gap: Spacing.two },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  postsHeader: { marginTop: Spacing.four },
  noPosts: { paddingBottom: Spacing.four },
  carRow: { flexDirection: 'row', gap: Spacing.two, paddingHorizontal: Spacing.three },
  addCar: {
    marginHorizontal: Spacing.three,
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
});
