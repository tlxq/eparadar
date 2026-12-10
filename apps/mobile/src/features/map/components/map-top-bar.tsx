import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { GhostIcon } from '@/components/ghost-icon';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Radius, Shadow, Spacing } from '@/constants/theme';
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
        style={({ pressed }) => [styles.me, pressed && styles.pressed]}
      >
        <View style={[styles.avatar, { borderColor: theme.text }]}>
          <Avatar name={name} avatarPath={avatarPath} size={MAP_BUTTON - 4} />
        </View>
        <View
          style={[
            styles.pill,
            {
              backgroundColor: ghost ? theme.brand : theme.backgroundElement,
              borderColor: ghost ? theme.brand : theme.border,
            },
          ]}
        >
          {ghost ? <GhostIcon size={16} color={theme.brandText} on /> : null}
          <ThemedText type="smallBold" style={{ color: ghost ? theme.brandText : theme.text }}>
            {status}
          </ThemedText>
        </View>
      </Pressable>
      <MapLayersButton />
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
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: Shadow.sm,
  },
  pressed: { opacity: 0.85 },
});
