import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { ActionSheet, type SheetAction } from '@/components/action-sheet';
import { Avatar } from '@/components/avatar';
import { GhostIcon } from '@/components/ghost-icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { Profile } from '@/features/profile/api';
import type { DbRow } from '@/lib/db-types';
import { showSharingOutcome, useSharingToggle } from '@/features/map/use-sharing-toggle';
import { sharingEndText } from '@/lib/sharing-duration';
import { t } from '@/i18n';

type MeSheetProps = {
  visible: boolean;
  profile: Profile | null | undefined;
  location: DbRow<'locations'> | null | undefined;
  onClose: () => void;
  onStatus: () => void;
};

export function MeSheet({ visible, profile, location, onClose, onStatus }: MeSheetProps) {
  const { setSharing, extendSharing, busy } = useSharingToggle();
  const ghost = !location?.sharing_enabled;
  const endsAt = ghost ? null : sharingEndText(location?.sharing_until);

  async function toggleGhost() {
    const outcome = await setSharing(ghost);
    if (outcome.failure || (ghost && !outcome.background)) {
      showSharingOutcome(outcome, ghost);
      return;
    }
    AccessibilityInfo.announceForAccessibility(ghost ? t('map.ghostOff') : t('map.ghostOn'));
  }

  const seenText = !location?.sharing_enabled
    ? t('meSheet.ghostOnText')
    : location.approximate_enabled
      ? t('meSheet.approximateText')
      : t('meSheet.exactText');
  const sharingText = endsAt ? `${t('meSheet.untilText', { time: endsAt })} ${seenText}` : seenText;

  const extendAction: SheetAction[] = endsAt
    ? [
        {
          label: t('meSheet.extend'),
          icon: 'time-outline',
          hint: t('meSheet.extendHint'),
          disabled: busy,
          onPress: extendSharing,
        },
      ]
    : [];

  const actions: SheetAction[] = [
    {
      label: ghost ? t('meSheet.ghostTurnOff') : t('meSheet.ghostTurnOn'),
      icon: (color) => <GhostIcon size={22} color={color} on={ghost} />,
      hint: ghost ? t('meSheet.ghostTurnOffHint') : t('meSheet.ghostTurnOnHint'),
      disabled: busy,
      onPress: toggleGhost,
    },
    ...extendAction,
    {
      label: location?.status_text ? t('meSheet.changeStatus') : t('meSheet.setStatus'),
      icon: 'chatbubble-ellipses-outline',
      hint: ghost ? t('meSheet.ghostFirst') : t('meSheet.statusHint'),
      disabled: ghost,
      onPress: onStatus,
    },
    {
      label: t('meSheet.changeSharing'),
      icon: 'options-outline',
      onPress: () => router.push('/settings'),
    },
    {
      label: t('meSheet.myProfile'),
      icon: 'person-circle-outline',
      onPress: () => router.push('/(tabs)/profile'),
    },
  ];

  return (
    <ActionSheet
      visible={visible}
      onClose={onClose}
      header={
        <View style={styles.header}>
          <Avatar name={profile?.display_name ?? ''} avatarPath={profile?.avatar_url} size={56} />
          <View style={styles.text}>
            <ThemedText type="smallBold">{t('meSheet.howFriendsSeeYou')}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {sharingText}
            </ThemedText>
          </View>
        </View>
      }
      actions={actions}
    />
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
  text: { flex: 1, gap: Spacing.one },
});
