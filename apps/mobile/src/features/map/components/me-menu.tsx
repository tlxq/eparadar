import { useWindowDimensions } from 'react-native';

import { GhostToggleIcon } from '@/components/ghost-toggle-icon';
import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { Popover } from '@/components/popover';
import { ThemedText } from '@/components/themed-text';
import { MapControl, Spacing } from '@/constants/theme';
import { useSharingToggle } from '@/features/map/use-sharing-toggle';
import { useTheme } from '@/hooks/use-theme';
import type { DbRow } from '@/lib/db-types';
import { sharingEndText } from '@/lib/sharing-duration';
import { t } from '@/i18n';

type MeMenuProps = {
  visible: boolean;
  location: DbRow<'locations'> | null | undefined;
  anchor: { x: number; y: number } | null;
  onClose: () => void;
  onStatus: () => void;
};

const MENU_WIDTH = 280;
const PIN_GAP = Spacing.four;

export function MeMenu({ visible, location, anchor, onClose, onStatus }: MeMenuProps) {
  const theme = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const { toggleSharing, extendSharing, busy } = useSharingToggle();
  const ghost = !location?.sharing_enabled;
  const endsAt = ghost ? null : sharingEndText(location?.sharing_until);

  const centre = anchor?.x ?? screenWidth / 2;
  const offset = Math.min(
    Math.max(centre - MENU_WIDTH / 2, MapControl.edge),
    screenWidth - MENU_WIDTH - MapControl.edge,
  );

  return (
    <Popover
      visible={visible}
      onClose={onClose}
      above={(anchor?.y ?? 0) - PIN_GAP}
      side="left"
      offset={offset}
      width={MENU_WIDTH}
      testID="me-menu"
    >
      {ghost ? (
        <ListRow
          title={t('meSheet.ghostTurnOff')}
          leading={<GhostToggleIcon size={24} color={theme.text} on />}
          accessibilityLabel={t('meSheet.ghostTurnOff')}
          onPress={() => {
            onClose();
            void toggleSharing(true);
          }}
        />
      ) : (
        <>
          <ListRow
            title={t('meMenu.status')}
            leading={<Icon name="chat-circle-dots" size={24} color={theme.text} />}
            trailing={
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {location?.status_text ?? t('meMenu.noStatus')}
              </ThemedText>
            }
            onPress={() => {
              onClose();
              onStatus();
            }}
          />
          <ListRow
            title={t('meMenu.sharesUntil')}
            leading={<Icon name="clock" size={24} color={theme.text} />}
            trailing={
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {endsAt ?? t('sharing.untilOff')}
              </ThemedText>
            }
            onPress={busy ? undefined : extendSharing}
          />
        </>
      )}
    </Popover>
  );
}
