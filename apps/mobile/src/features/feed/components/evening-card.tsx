import { useMemo } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { ThemedText } from '@/components/themed-text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { isEvening, isLive, isTonight } from '@/features/feed/evening';
import { fetchSpots } from '@/features/map/spots';
import { useMeetups } from '@/features/meetups/hooks';
import { useUserId } from '@/hooks/use-user-id';
import { type FriendLocation } from '@/features/map/api';
import { queryKeys } from '@/lib/query-keys';

const NIGHT = Colors.dark;

export function EveningCard({ friendsOut }: { friendsOut: FriendLocation[] }) {
  const userId = useUserId();
  const evening = isEvening();
  const { data: spots } = useQuery({
    queryKey: queryKeys.spots(),
    queryFn: fetchSpots,
    enabled: !!userId && evening,
    refetchInterval: 60000,
  });
  const { data: meetups } = useMeetups();

  const tonight = useMemo(() => (meetups ?? []).filter((m) => isTonight(m.starts_at)), [meetups]);
  const spotCount = useMemo(
    () => (spots ?? []).filter((s) => isLive(s.expires_at) && s.kind !== 'varning').length,
    [spots],
  );

  if (!evening) return null;

  const parts = [
    friendsOut.length > 0 ? t('evening.friendsOut', { count: friendsOut.length }) : null,
    spotCount > 0 ? t('evening.spots', { count: spotCount }) : null,
    tonight.length > 0 ? t('evening.meetups', { count: tonight.length }) : null,
  ].filter(Boolean);
  const summary = parts.length > 0 ? parts.join(' · ') : t('evening.calm');
  const label =
    parts.length > 0
      ? t('evening.label', { parts: parts.join(', ') })
      : `${t('evening.title')}. ${t('evening.calm')}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.navigate('/karta')}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: NIGHT.background, borderColor: NIGHT.separator },
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name="moon" size={16} color={NIGHT.brandOnSurface} />
      <View style={styles.text}>
        <ThemedText type="headline" style={{ color: NIGHT.text }}>
          {t('evening.title')}
        </ThemedText>
        <ThemedText type="caption" style={{ color: NIGHT.textSecondary }} numberOfLines={1}>
          {summary}
        </ThemedText>
      </View>
      <Ionicons name="chevron-forward" size={18} color={NIGHT.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.one,
    marginBottom: Spacing.two,
  },
  pressed: { opacity: 0.85 },
  text: { flex: 1, gap: Spacing.half },
});
