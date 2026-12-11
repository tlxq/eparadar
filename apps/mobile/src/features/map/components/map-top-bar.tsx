import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { Avatar } from '@/components/avatar';
import { Chip } from '@/components/chip';
import { GhostIcon } from '@/components/ghost-icon';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Pressed, Radius, Shadow, Spacing } from '@/constants/theme';
import { MAP_BUTTON, MapLayersButton } from '@/features/map/components/map-layers-button';
import { useTheme } from '@/hooks/use-theme';
import { tapHaptic } from '@/lib/haptics';

type MapTopBarProps = {
  top: number;
  name: string;
  avatarPath?: string | null;
  ghost: boolean;
  sharingEndsAt: string | null;
  onOpenMe: () => void;
};

export function MapTopBar({
  top,
  name,
  avatarPath,
  ghost,
  sharingEndsAt,
  onOpenMe,
}: MapTopBarProps) {
  const theme = useTheme();
  const status = ghost
    ? t('mapActions.ghostOn')
    : sharingEndsAt
      ? t('mapActions.sharingUntil', { time: sharingEndsAt })
      : t('mapActions.sharing');

  return (
    <View style={[styles.row, { top }]} pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('mapActions.meWithStatus', { status })}
        onPress={() => {
          tapHaptic();
          onOpenMe();
        }}
        hitSlop={4}
        style={({ pressed }) => [styles.me, pressed && Pressed.control]}
      >
        <View style={[styles.avatar, { borderColor: theme.text }]}>
          <Avatar name={name} avatarPath={avatarPath} size={MAP_BUTTON - 4} />
        </View>
        <View
          style={[
            styles.pill,
            { backgroundColor: theme.backgroundElement, borderColor: theme.border },
          ]}
        >
          {ghost ? (
            <GhostIcon size={16} color={theme.text} on />
          ) : (
            <View style={[styles.dot, { backgroundColor: theme.success }]} />
          )}
          <ThemedText type="smallBold" numberOfLines={1} style={styles.status}>
            {status}
          </ThemedText>
          <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
        </View>
      </Pressable>
      <View style={styles.right}>
        <Chip
          label={t('meetupList.title')}
          selected={false}
          leading={(_selected, color) => (
            <Ionicons name="calendar-outline" size={16} color={color} />
          )}
          onPress={() => router.push('/meetups')}
        />
        <MapLayersButton />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  me: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexShrink: 1 },
  avatar: {
    width: MAP_BUTTON,
    height: MAP_BUTTON,
    borderRadius: Radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: Shadow.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    flexShrink: 1,
    minHeight: 32,
    paddingVertical: Spacing.one,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.two,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: Shadow.sm,
  },
  dot: { width: 8, height: 8, borderRadius: Radius.pill },
  status: { flexShrink: 1 },
});
