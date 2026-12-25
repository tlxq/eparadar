import { ScrollView, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Tappable } from '@/components/tappable';
import { ThemedText } from '@/components/themed-text';
import { MapControl, Radius, Shadow, Spacing } from '@/constants/theme';
import { isPositionFresh } from '@/features/map/freshness';
import { hasActiveStatus } from '@/features/map/components/friend-status-card';
import type { friendMarkers } from '@/features/map/markers';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

type RowFriend = ReturnType<typeof friendMarkers>[number];

type FriendsRowProps = {
  friends: RowFriend[];
  bottom: number;
  left: number;
  right: number;
  onPick: (id: string) => void;
};

const AVATAR = 36;

export function FriendsRow({ friends, bottom, left, right, onPick }: FriendsRowProps) {
  const theme = useTheme();

  if (friends.length === 0) return null;

  return (
    <View
      style={[styles.container, { bottom, left, right }]}
      pointerEvents="box-none"
      testID="friends-row"
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        accessibilityLabel={t('mapRow.label')}
      >
        {friends.map((friend) => {
          const status = hasActiveStatus(friend) ? friend.status : null;
          const ring = isPositionFresh(friend.updatedAt) ? theme.brandOnSurface : 'transparent';
          return (
            <Tappable
              key={friend.id}
              accessibilityLabel={
                status
                  ? t('mapRow.showWithStatus', { name: friend.label, status })
                  : t('mapRow.show', { name: friend.label })
              }
              onPress={() => onPick(friend.id)}
              feedback="control"
              style={[
                styles.item,
                { backgroundColor: theme.backgroundElement, borderColor: theme.border },
              ]}
              testID={`friends-row-${friend.id}`}
            >
              <View style={[styles.ring, { borderColor: ring }]}>
                <Avatar name={friend.label} imageUrl={friend.avatarUrl} size={AVATAR} />
              </View>
              <ThemedText type="smallBold" numberOfLines={1} style={styles.name}>
                {friend.label.split(' ')[0]}
              </ThemedText>
            </Tappable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute' },
  row: { gap: MapControl.gap, alignItems: 'center', paddingVertical: Spacing.one },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minHeight: MapControl.size,
    paddingLeft: Spacing.half,
    paddingRight: Spacing.three,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: Shadow.sm,
  },
  ring: { borderWidth: 2, borderRadius: Radius.pill, padding: Spacing.half },
  name: { maxWidth: 120 },
});
