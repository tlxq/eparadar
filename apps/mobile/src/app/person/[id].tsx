import { useMemo, useRef, type ReactNode } from 'react';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import {
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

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
import { ThemedText } from '@/components/themed-text';
import { loadError, t } from '@/i18n';
import { Pressed, Radius, Spacing } from '@/constants/theme';
import { useOutgoingRequests, useSendFriendRequest } from '@/features/friends/hooks';
import { carColorHex } from '@/features/map/car-colors';
import { useStartChat } from '@/features/chat/use-start-chat';
import { useFriendLocations } from '@/features/map/hooks';
import { latestCarColor } from '@/features/map/markers';
import { useModerationItems } from '@/features/moderation/use-moderation-items';
import { PostGrid, PostGridSkeleton } from '@/features/profile/components/post-grid';
import { CarCard, Stat } from '@/features/profile/components/profile-parts';
import {
  useIsFriend,
  useMutualFriends,
  usePersonCars,
  usePersonPostCount,
  usePersonPosts,
  usePersonProfile,
} from '@/features/profile/hooks';
import { useHeaderReveal } from '@/hooks/use-header-reveal';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useTheme } from '@/hooks/use-theme';
import { useUserId } from '@/hooks/use-user-id';
import { openCar, openProfile } from '@/store/person-sheet';

const ON_WEB = Platform.OS === 'web';
const AVATAR_SIZE = 96;
const BIG_CAR_WIDTH = 240;
const TITLE_REVEAL_Y = 140;
const GLOW_HEIGHT = 360;
const MUTUAL_AVATAR_SIZE = 52;
const MUTUAL_WIDTH = 64;
const CAR_CAPTION_HEIGHT = 52;
const RING_WIDTH = 3;
const BIO_MAX_WIDTH = 320;
const NAME_SKELETON_WIDTH = 160;
const NAME_SKELETON_HEIGHT = 22;
const USERNAME_SKELETON_WIDTH = 100;

type Section = 'cars' | 'mutual' | 'posts';

export default function PersonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const myUserId = useUserId();
  if (id && id === myUserId) return <Redirect href="/profile" />;
  return <PersonProfile key={id} personId={id} />;
}

function PersonProfile({ personId }: { personId: string }) {
  const theme = useTheme();
  const moderationItems = useModerationItems();
  const sendRequest = useSendFriendRequest();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef<Record<Section, number>>({ cars: 0, mutual: 0, posts: 0 });
  const { startChat, busy } = useStartChat();
  const reveal = useHeaderReveal(TITLE_REVEAL_Y);

  const profileQuery = usePersonProfile(personId);
  const profile = profileQuery.data;
  const { isFriend } = useIsFriend(personId);
  const carsQuery = usePersonCars(personId, isFriend);
  const cars = carsQuery.data;
  const mutualQuery = useMutualFriends(personId, isFriend);
  const postCountQuery = usePersonPostCount(personId, isFriend);
  const postsQuery = usePersonPosts(personId, isFriend);
  const posts = useMemo(() => postsQuery.data?.pages.flat() ?? [], [postsQuery.data]);
  const { data: outgoing } = useOutgoingRequests();
  const { data: locations } = useFriendLocations();
  const pull = usePullRefresh(() =>
    Promise.all([
      profileQuery.refetch(),
      ...(isFriend
        ? [
            carsQuery.refetch(),
            mutualQuery.refetch(),
            postCountQuery.refetch(),
            postsQuery.refetch(),
          ]
        : []),
    ]),
  );

  const name = profile?.display_name ?? '';
  const glow = carColorHex(latestCarColor(cars));
  const requested = !!outgoing?.some((r) => r.addressee_id === personId);
  const location = locations?.find((l) => l.user_id === personId) ?? null;

  const hasPostsSection = postsQuery.isLoading || postsQuery.isError || posts.length > 0;

  function scrollTo(section: Section) {
    scrollRef.current?.scrollTo({ y: Math.max(0, offsets.current[section] - Spacing.three) });
  }

  function requestFriend() {
    sendRequest.mutate({ userId: personId, name });
  }

  const menu: MenuItem[] = moderationItems({
    report: { type: 'profile', id: personId, userId: personId, name },
    disabled: !profile,
    onBlocked: () => (router.canGoBack() ? router.back() : router.replace('/feed')),
  });

  if (profileQuery.isError && !profile) {
    return (
      <Shell title="" menu={[]}>
        <ErrorState message={loadError('profile')} onRetry={profileQuery.refetch} />
      </Shell>
    );
  }

  if (profileQuery.isSuccess && !profile) {
    return (
      <Shell title="" menu={[]}>
        <EmptyState
          icon="person-outline"
          title={t('person.missingTitle')}
          message={t('person.missingMessage')}
          action={{
            label: t('common.back'),
            onPress: () => (router.canGoBack() ? router.back() : router.replace('/feed')),
          }}
        />
      </Shell>
    );
  }

  return (
    <Shell title={name} menu={menu} glow={glow} titleVisible={reveal.revealed}>
      <ScrollView
        ref={scrollRef}
        onScroll={reveal.onScroll}
        scrollEventThrottle={reveal.scrollEventThrottle}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <BrandRefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} />
        }
      >
        <View style={styles.padded}>
          <View style={styles.hero}>
            <View
              style={[
                styles.ring,
                { borderColor: glow, shadowColor: glow, backgroundColor: theme.background },
              ]}
            >
              {profile ? (
                <Avatar name={name} avatarPath={profile.avatar_url} size={AVATAR_SIZE} />
              ) : (
                <Skeleton width={AVATAR_SIZE} height={AVATAR_SIZE} radius={AVATAR_SIZE / 2} />
              )}
            </View>
            {profile ? (
              <>
                <ThemedText type="subtitle" style={styles.center}>
                  {name}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  @{profile.username}
                </ThemedText>
                {isFriend && profile.bio ? (
                  <ThemedText style={[styles.center, styles.bio]}>{profile.bio}</ThemedText>
                ) : null}
              </>
            ) : (
              <View style={styles.heroSkeleton}>
                <Skeleton width={NAME_SKELETON_WIDTH} height={NAME_SKELETON_HEIGHT} />
                <Skeleton width={USERNAME_SKELETON_WIDTH} />
              </View>
            )}
          </View>

          {isFriend && ON_WEB ? null : isFriend ? (
            <View style={styles.actionBlock}>
              <View style={styles.actions}>
                <View style={styles.flex}>
                  <Button
                    label={t('words.chat')}
                    icon="chatbubble-outline"
                    loading={busy}
                    onPress={() => startChat(personId)}
                  />
                </View>
                <View style={styles.flex}>
                  <Button
                    label={t('words.showOnMap')}
                    icon="map-outline"
                    variant="secondary"
                    disabled={!location}
                    onPress={() =>
                      router.navigate({ pathname: '/karta', params: { focus: personId } })
                    }
                  />
                </View>
              </View>
              {location ? null : (
                <ThemedText type="caption" themeColor="textSecondary" style={styles.center}>
                  {t('personSheet.notSharing')}
                </ThemedText>
              )}
            </View>
          ) : (
            <Button
              label={requested ? t('words.requestSent') : t('words.addFriend')}
              icon="person-add-outline"
              disabled={requested || !profile}
              onPress={requestFriend}
            />
          )}

          {isFriend ? (
            <View style={styles.stats}>
              <Stat
                value={cars?.length}
                label={(count: number) => t('counts.vehicles', { count })}
                hint={t('person.showingVehicles')}
                onPress={() => scrollTo('cars')}
              />
              <Stat
                value={mutualQuery.data?.length}
                label={(count: number) => t('counts.mutualFriends', { count })}
                hint={t('person.showingMutual')}
                onPress={() => scrollTo('mutual')}
              />
              <Stat
                value={postCountQuery.data}
                label={(count: number) => t('counts.posts', { count })}
                hint={t('person.showingPosts')}
                onPress={hasPostsSection ? () => scrollTo('posts') : undefined}
              />
            </View>
          ) : null}
        </View>

        {isFriend ? (
          <View
            onLayout={(event) => {
              offsets.current.cars = event.nativeEvent.layout.y;
            }}
            style={styles.section}
          >
            <SectionLabel style={styles.label}>{t('words.vehicles')}</SectionLabel>
            {cars && cars.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.carRow}
              >
                {cars.map((car) => (
                  <CarCard
                    key={car.id}
                    car={car}
                    width={BIG_CAR_WIDTH}
                    onPress={() => openCar(car.id)}
                  />
                ))}
              </ScrollView>
            ) : cars ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
                {t('person.noCars', {
                  name: name || t('person.they'),
                })}
              </ThemedText>
            ) : carsQuery.isError ? (
              <ErrorState message={loadError('vehicles')} onRetry={carsQuery.refetch} />
            ) : (
              <View style={styles.carRow}>
                <Skeleton
                  width={BIG_CAR_WIDTH}
                  height={BIG_CAR_WIDTH + CAR_CAPTION_HEIGHT}
                  radius={Radius.lg}
                />
              </View>
            )}
          </View>
        ) : null}

        {isFriend ? (
          <>
            <View
              onLayout={(event) => {
                offsets.current.mutual = event.nativeEvent.layout.y;
              }}
              style={styles.section}
            >
              <SectionLabel style={styles.label}>{t('words.mutualFriends')}</SectionLabel>
              {mutualQuery.data && mutualQuery.data.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.mutualRow}
                >
                  {mutualQuery.data.map((friend) => (
                    <MutualFriend
                      key={friend.id}
                      name={friend.display_name}
                      avatarPath={friend.avatar_url}
                      onPress={() => openProfile(friend.id)}
                    />
                  ))}
                </ScrollView>
              ) : mutualQuery.data ? (
                <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
                  {t('person.noMutual')}
                </ThemedText>
              ) : (
                <View style={styles.mutualRow}>
                  {[0, 1, 2, 3].map((index) => (
                    <Skeleton
                      key={index}
                      width={MUTUAL_AVATAR_SIZE}
                      height={MUTUAL_AVATAR_SIZE}
                      radius={MUTUAL_AVATAR_SIZE / 2}
                    />
                  ))}
                </View>
              )}
            </View>

            {hasPostsSection ? (
              <View
                onLayout={(event) => {
                  offsets.current.posts = event.nativeEvent.layout.y;
                }}
                style={styles.section}
              >
                <SectionLabel style={styles.label}>{t('person.posts')}</SectionLabel>
                {postsQuery.isLoading ? (
                  <PostGridSkeleton />
                ) : postsQuery.isError && posts.length === 0 ? (
                  <ErrorState message={loadError('posts')} onRetry={postsQuery.refetch} />
                ) : (
                  <PostGrid posts={posts} />
                )}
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
              </View>
            ) : null}
          </>
        ) : profile ? (
          <View
            style={[styles.locked, { backgroundColor: theme.backgroundElement }]}
            accessibilityRole="text"
          >
            <Ionicons name="lock-closed-outline" size={22} color={theme.textSecondary} />
            <View style={styles.flex}>
              <ThemedText type="smallBold">{t('person.notFriendsTitle')}</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {t('person.notFriendsMessage', { name })}
              </ThemedText>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </Shell>
  );
}

type ShellProps = {
  title: string;
  menu: MenuItem[];
  glow?: string;
  titleVisible?: boolean;
  children: ReactNode;
};

function Shell({ title, menu, glow, titleVisible, children }: ShellProps) {
  return (
    <ScreenBackground style={styles.container}>
      {glow ? (
        <LinearGradient
          colors={[`${glow}59`, `${glow}00`]}
          style={styles.glow}
          pointerEvents="none"
        />
      ) : null}
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader
          title={title}
          titleVisible={titleVisible}
          actions={
            menu.length > 0 ? (
              <DropdownButton
                items={menu}
                accessibilityLabel={t('common.moreFor', { name: title })}
              />
            ) : null
          }
        />
        {children}
      </SafeAreaView>
    </ScreenBackground>
  );
}

function MutualFriend({
  name,
  avatarPath,
  onPress,
}: {
  name: string;
  avatarPath: string | null;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('detail.showPerson', { name })}
      onPress={onPress}
      style={({ pressed }) => [styles.mutual, pressed && Pressed.content]}
    >
      <Avatar name={name} avatarPath={avatarPath} size={MUTUAL_AVATAR_SIZE} />
      <ThemedText type="caption" numberOfLines={1} style={styles.center}>
        {name}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: GLOW_HEIGHT },
  scroll: { paddingBottom: Spacing.six, gap: Spacing.four },
  padded: { paddingHorizontal: Spacing.three, gap: Spacing.three },
  hero: { alignItems: 'center', gap: Spacing.one },
  heroSkeleton: { alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.two },
  ring: {
    borderWidth: RING_WIDTH,
    borderRadius: AVATAR_SIZE / 2 + RING_WIDTH * 2,
    padding: RING_WIDTH,
    marginBottom: Spacing.two,
    shadowOpacity: 0.7,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  center: { textAlign: 'center' },
  bio: { maxWidth: BIO_MAX_WIDTH, marginTop: Spacing.one },
  actionBlock: { gap: Spacing.two },
  actions: { flexDirection: 'row', gap: Spacing.two },
  flex: { flex: 1 },
  stats: { flexDirection: 'row', gap: Spacing.two },
  section: { gap: Spacing.two },
  label: { paddingHorizontal: Spacing.three },
  note: { paddingHorizontal: Spacing.three },
  carRow: { flexDirection: 'row', gap: Spacing.two, paddingHorizontal: Spacing.three },
  mutualRow: { flexDirection: 'row', gap: Spacing.three, paddingHorizontal: Spacing.three },
  mutual: { width: MUTUAL_WIDTH, alignItems: 'center', gap: Spacing.one },
  locked: {
    marginHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.lg,
  },
});
