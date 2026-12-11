import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { DropdownButton } from '@/components/dropdown-menu';
import { EmptyState } from '@/components/empty-state';
import { ListRow } from '@/components/list-row';
import { ScreenBackground } from '@/components/screen-background';
import { SectionLabel } from '@/components/section-label';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Radius, Spacing } from '@/constants/theme';
import { RadarHero } from '@/features/friends/components/radar-hero';
import type { NearbyPerson } from '@/features/friends/nearby';
import { useSendFriendRequest } from '@/features/friends/hooks';
import { useNearbyRadar } from '@/features/friends/use-nearby-radar';
import { useTheme } from '@/hooks/use-theme';
import { queryKeys } from '@/lib/query-keys';
import { useModerationItems } from '@/features/moderation/use-moderation-items';
import { useRadarIgnoreStore } from '@/store/radar-ignore';
import { showUndoToast } from '@/store/toast';
import { useUserId } from '@/hooks/use-user-id';
import { ModalHeader } from '@/components/modal-header';

const RADAR_SIZE = 220;
const SEARCH_TIMEOUT_MS = 30000;
const BLIP_SIZE = 44;
const BLIP_SPOTS = [
  { x: 0.68, y: 0.3 },
  { x: 0.28, y: 0.64 },
  { x: 0.72, y: 0.7 },
  { x: 0.32, y: 0.28 },
  { x: 0.5, y: 0.84 },
] as const;

function Blips({ people }: { people: NearbyPerson[] }) {
  const theme = useTheme();
  return (
    <>
      {people.slice(0, BLIP_SPOTS.length).map((person, index) => (
        <View
          key={person.user_id}
          pointerEvents="none"
          style={[
            styles.blip,
            {
              left: BLIP_SPOTS[index].x * RADAR_SIZE - BLIP_SIZE / 2,
              top: BLIP_SPOTS[index].y * RADAR_SIZE - BLIP_SIZE / 2,
              borderColor: theme.brand,
            },
          ]}
        >
          <Avatar name={person.display_name} avatarPath={person.avatar_url} size={BLIP_SIZE - 6} />
        </View>
      ))}
    </>
  );
}

function PersonRow({ person, myUserId }: { person: NearbyPerson; myUserId: string }) {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const moderationItems = useModerationItems();
  const ignore = useRadarIgnoreStore((state) => state.ignore);
  const unignore = useRadarIgnoreStore((state) => state.unignore);

  function handleIgnore() {
    ignore(person.user_id);
    showUndoToast({
      message: t('nearby.ignored', { name: person.display_name }),
      onUndo: () => unignore(person.user_id),
    });
  }

  const add = useSendFriendRequest();

  const accepted = add.data?.status === 'accepted';
  const sent = !accepted && (person.request_state === 'sent' || add.isSuccess);

  return (
    <ListRow
      title={person.display_name}
      subtitle={
        person.request_state === 'received' && !accepted
          ? t('nearby.wantsToBeFriends')
          : `@${person.username}`
      }
      leading={<Avatar name={person.display_name} avatarPath={person.avatar_url} size={48} />}
      trailing={
        <View style={styles.trailing}>
          {accepted ? (
            <View style={styles.sent}>
              <Ionicons name="checkmark" size={16} color={theme.success} />
              <ThemedText type="smallBold" themeColor="success">
                {t('words.friends')}
              </ThemedText>
            </View>
          ) : sent ? (
            <View style={styles.sent}>
              <Ionicons name="checkmark" size={16} color={theme.success} />
              <ThemedText type="smallBold" themeColor="success">
                {t('words.sent')}
              </ThemedText>
            </View>
          ) : (
            <Button
              label={person.request_state === 'received' ? t('words.accept') : t('words.add')}
              size="sm"
              loading={add.isPending}
              onPress={() => add.mutate({ userId: person.user_id, name: person.display_name })}
            />
          )}
          <DropdownButton
            variant="plain"
            size={36}
            accessibilityLabel={t('common.moreFor', { name: person.display_name })}
            items={[
              {
                label: t('nearby.ignore'),
                icon: 'eye-off-outline',
                hint: t('nearby.ignoreHint'),
                onPress: handleIgnore,
              },
              ...moderationItems({
                report: {
                  type: 'profile',
                  id: person.user_id,
                  userId: person.user_id,
                  name: person.display_name,
                },
                onBlocked: () =>
                  queryClient.invalidateQueries({ queryKey: queryKeys.allNearby(myUserId) }),
              }),
            ]}
          />
        </View>
      }
    />
  );
}

function PermissionPrompt({ blocked, onAllow }: { blocked: boolean; onAllow: () => void }) {
  return (
    <View style={styles.centerFill}>
      <EmptyState
        icon="location-outline"
        title={t('nearby.locationTitle')}
        message={t('nearby.locationMessage')}
        action={
          blocked
            ? {
                label: t('common.openSettings'),
                icon: 'settings-outline',
                onPress: () => Linking.openSettings(),
              }
            : { label: t('nearby.allowLocation'), icon: 'location', onPress: onAllow }
        }
      />
    </View>
  );
}

export default function NearbyRadarScreen() {
  const theme = useTheme();
  const userId = useUserId();
  const [timedOut, setTimedOut] = useState(false);
  const {
    permission,
    requestPermission,
    locating,
    people: found,
    isError,
  } = useNearbyRadar(userId, timedOut);
  const ignored = useRadarIgnoreStore((state) => state.ignored);
  const people = found.filter((person) => !ignored.includes(person.user_id));
  const needsPermission =
    permission === 'undetermined' || permission === 'denied' || permission === 'blocked';
  const foundSomeone = people.length > 0;

  useEffect(() => {
    if (permission !== 'granted' || timedOut || foundSomeone) return;
    const timer = setTimeout(() => setTimedOut(true), SEARCH_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [permission, timedOut, foundSomeone]);

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ModalHeader title={t('words.radar')} leading="close" />

        {needsPermission ? (
          <PermissionPrompt blocked={permission === 'blocked'} onAllow={requestPermission} />
        ) : timedOut ? (
          <View style={styles.centerFill} accessibilityLiveRegion="polite">
            <EmptyState
              icon="radio-outline"
              title={t('nearby.noneTitle')}
              message={t('nearby.noneMessage')}
              action={{
                label: t('words.scanCode'),
                icon: 'scan-outline',
                onPress: () => router.replace('/friends/scan'),
              }}
            />
            <View style={styles.retry}>
              <Button
                label={t('nearby.searchAgain')}
                icon="refresh"
                variant="ghost"
                onPress={() => setTimedOut(false)}
              />
            </View>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.radar}>
              <RadarHero size={RADAR_SIZE} />
              <Blips people={people} />
            </View>
            <View style={[styles.pill, { backgroundColor: theme.backgroundElement }]}>
              <View style={[styles.dot, { backgroundColor: theme.success }]} />
              <ThemedText type="caption" themeColor="textSecondary">
                {t('nearby.visibleWhileOpen')}
              </ThemedText>
            </View>

            {people.length > 0 ? (
              <View style={styles.list} accessibilityLiveRegion="polite">
                <SectionLabel style={styles.sectionLabel}>
                  {t('nearby.count', { n: people.length })}
                </SectionLabel>
                {people.map((person) => (
                  <PersonRow key={person.user_id} person={person} myUserId={userId!} />
                ))}
              </View>
            ) : (
              <View style={styles.searching}>
                <ThemedText type="headline" style={styles.center}>
                  {locating ? t('nearby.locating') : t('nearby.searching')}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
                  {t('nearby.searchingHint')}
                </ThemedText>
                {isError ? (
                  <ThemedText type="error" style={styles.center}>
                    {t('nearby.lostContact')}
                  </ThemedText>
                ) : null}
              </View>
            )}
          </ScrollView>
        )}

        <View style={styles.footer}>
          <Button
            label={t('nearby.showCodeInstead')}
            icon="qr-code-outline"
            variant="secondary"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/friends/add'))}
          />
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    alignItems: 'stretch',
    gap: Spacing.three,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.four,
  },
  radar: { width: RADAR_SIZE, height: RADAR_SIZE, alignSelf: 'center', marginBottom: Spacing.two },
  blip: {
    position: 'absolute',
    width: BLIP_SIZE,
    height: BLIP_SIZE,
    borderRadius: BLIP_SIZE / 2,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  list: { marginTop: Spacing.two },
  sectionLabel: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.one,
  },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  sent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
  },
  searching: { gap: Spacing.two, paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
  center: { textAlign: 'center' },
  centerFill: { flex: 1, justifyContent: 'center' },
  retry: { alignSelf: 'center' },
  footer: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
});
