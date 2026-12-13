import { StyleSheet, View } from 'react-native';

import { ActionSheet, type SheetAction } from '@/components/action-sheet';
import { Avatar } from '@/components/avatar';
import { GhostToggleIcon } from '@/components/ghost-toggle-icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { Profile } from '@/features/profile/api';
import type { DbRow } from '@/lib/db-types';
import { PrecisionPicker } from '@/features/map/components/precision-picker';
import { useSharingPrecision } from '@/features/map/use-sharing-precision';
import { useSharingToggle } from '@/features/map/use-sharing-toggle';
import { sharingEndText } from '@/lib/sharing-duration';
import { t } from '@/i18n';

type MeSheetProps = {
  visible: boolean;
  profile: Profile | null | undefined;
  location: DbRow<'locations'> | null | undefined;
  ring?: string;
  onClose: () => void;
  onStatus: () => void;
};

export function MeSheet({ visible, profile, location, ring, onClose, onStatus }: MeSheetProps) {
  const { toggleSharing, extendSharing, busy } = useSharingToggle();
  const ghost = !location?.sharing_enabled;
  const endsAt = ghost ? null : sharingEndText(location?.sharing_until);
  const precision = useSharingPrecision(location?.approximate_enabled ?? false);

  const durationAction: SheetAction[] = ghost
    ? []
    : [
        {
          label: t('sharing.durationLabel'),
          icon: 'clock',
          hint: endsAt ? t('sharing.endsAt', { time: endsAt }) : t('sharing.untilOff'),
          disabled: busy,
          onPress: extendSharing,
        },
      ];

  const actions: SheetAction[] = [
    {
      label: ghost ? t('meSheet.ghostTurnOff') : t('meSheet.ghostTurnOn'),
      icon: (color) => <GhostToggleIcon size={24} color={color} on={ghost} />,
      hint: ghost ? t('meSheet.ghostTurnOffHint') : t('meSheet.ghostTurnOnHint'),
      disabled: busy,
      onPress: () => toggleSharing(ghost),
    },
    ...durationAction,
    {
      label: location?.status_text ? t('meSheet.changeStatus') : t('meSheet.setStatus'),
      icon: 'chat-circle-dots',
      hint: ghost ? t('meSheet.ghostFirst') : t('meSheet.statusHint'),
      disabled: ghost,
      onPress: onStatus,
    },
  ];

  return (
    <ActionSheet
      visible={visible}
      onClose={onClose}
      header={
        <View style={styles.header}>
          <View style={styles.identity}>
            <Avatar
              name={profile?.display_name ?? ''}
              avatarPath={profile?.avatar_url}
              ring={ring}
              size={56}
            />
            <View style={styles.text}>
              <ThemedText type="smallBold">{t('meSheet.howFriendsSeeYou')}</ThemedText>
              {ghost ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {t('meSheet.ghostOnText')}
                </ThemedText>
              ) : null}
            </View>
          </View>
          {ghost ? null : (
            <PrecisionPicker
              approximate={precision.approximate}
              onChange={precision.setApproximate}
              disabled={precision.busy}
            />
          )}
        </View>
      }
      actions={actions}
    />
  );
}

const styles = StyleSheet.create({
  header: { gap: Spacing.three, paddingHorizontal: Spacing.three, paddingBottom: Spacing.three },
  identity: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  text: { flex: 1, gap: Spacing.one },
});
