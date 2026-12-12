import { useMemo } from 'react';
import { Icon } from '@/components/icon';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { t } from '@/i18n';
import { Avatar } from '@/components/avatar';
import { SectionLabel } from '@/components/section-label';
import { ThemedText } from '@/components/themed-text';
import { Pressed, Radius, Spacing } from '@/constants/theme';
import { carColorHex } from '@/features/map/car-colors';
import { latestCarColor } from '@/features/map/markers';
import { useTheme } from '@/hooks/use-theme';
import { useUserId } from '@/hooks/use-user-id';
import { type FriendLocation } from '@/features/map/api';
import { isEvening, isLive, isTonight } from '@/features/feed/evening';
import { fetchSpots } from '@/features/map/spots';
import { useMeetups } from '@/features/meetups/hooks';
import { queryKeys } from '@/lib/query-keys';

const AVATAR = 68;
const ITEM_WIDTH = AVATAR + 24;

function liveStatus(friend: FriendLocation) {
  if (!friend.status_text) return null;
  if (friend.status_expires_at && new Date(friend.status_expires_at).getTime() < Date.now()) {
    return null;
  }
  return friend.status_text;
}

function useEveningSummary(friendsOut: number, enabled: boolean) {
  const userId = useUserId();
  const evening = enabled && isEvening();
  const { data: spots } = useQuery({
    queryKey: queryKeys.spots(),
    queryFn: fetchSpots,
    enabled: !!userId && evening,
    refetchInterval: 60000,
  });
  const { data: meetups } = useMeetups();
  const tonight = useMemo(
    () => (meetups ?? []).filter((m) => isTonight(m.starts_at)).length,
    [meetups],
  );
  const spotCount = useMemo(
    () => (spots ?? []).filter((s) => isLive(s.expires_at) && s.kind !== 'varning').length,
    [spots],
  );

  if (!evening) return null;
  const parts = [
    friendsOut > 0 ? t('evening.friendsOut', { count: friendsOut }) : null,
    spotCount > 0 ? t('evening.spots', { count: spotCount }) : null,
    tonight > 0 ? t('evening.meetups', { count: tonight }) : null,
  ].filter((part): part is string => !!part);
  return parts.length > 0
    ? {
        text: [t('evening.title'), ...parts].join(' · '),
        label: t('evening.label', { parts: parts.join(', ') }),
      }
    : {
        text: `${t('evening.title')} · ${t('evening.calm')}`,
        label: `${t('evening.title')}. ${t('evening.calm')}`,
      };
}

export function OnMapRow({
  friends,
  evening: eveningEnabled,
}: {
  friends: FriendLocation[];
  evening: boolean;
}) {
  const theme = useTheme();
  const evening = useEveningSummary(friends.length, eveningEnabled);

  if (friends.length === 0 && !evening) return null;

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={evening?.label ?? t('feed.openMap')}
        onPress={() =>
          evening
            ? router.navigate({ pathname: '/karta', params: { hang: '1' } })
            : router.navigate('/karta')
        }
        hitSlop={{ top: 12, bottom: 12 }}
        style={({ pressed }) => [styles.header, pressed && Pressed.content]}
      >
        {evening ? <Icon name="moon" size={16} color={theme.brandOnSurface} /> : null}
        <SectionLabel style={styles.headerText}>{evening?.text ?? t('feed.onMapNow')}</SectionLabel>
        <Icon name="caret-right" size={16} color={theme.textSecondary} />
      </Pressable>
      {friends.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {friends.map((friend) => {
            const name = friend.profile.display_name;
            const status = liveStatus(friend);
            const ring = carColorHex(latestCarColor(friend.profile.cars));
            return (
              <Pressable
                key={friend.user_id}
                accessibilityRole="button"
                accessibilityLabel={
                  status ? t('feed.onMapWithStatus', { name, status }) : t('feed.onMap', { name })
                }
                onPress={() =>
                  router.navigate({ pathname: '/karta', params: { focus: friend.user_id } })
                }
                style={({ pressed }) => [styles.item, pressed && Pressed.content]}
              >
                <View style={[styles.ring, { borderColor: ring }]}>
                  <Avatar name={name} avatarPath={friend.profile.avatar_url} size={AVATAR} />
                </View>
                {status ? (
                  <View
                    style={[
                      styles.bubble,
                      { backgroundColor: theme.backgroundElement, borderColor: theme.background },
                    ]}
                  >
                    <ThemedText type="caption" numberOfLines={2} style={styles.status}>
                      {status}
                    </ThemedText>
                  </View>
                ) : null}
                <ThemedText type="caption" numberOfLines={1} style={styles.name}>
                  {name.split(' ')[0]}
                </ThemedText>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two, paddingBottom: Spacing.three },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, minHeight: 24 },
  headerText: { flex: 1 },
  row: { gap: Spacing.two, paddingRight: Spacing.three },
  item: { alignItems: 'center', width: ITEM_WIDTH },
  ring: { borderWidth: 2.5, borderRadius: (AVATAR + 10) / 2, padding: 2.5 },
  bubble: {
    marginTop: -Spacing.three,
    maxWidth: ITEM_WIDTH,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Radius.md,
    borderWidth: 2,
  },
  status: { textAlign: 'center' },
  name: { maxWidth: ITEM_WIDTH, marginTop: Spacing.one },
});
