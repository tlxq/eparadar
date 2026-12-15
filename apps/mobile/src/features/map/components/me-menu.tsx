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
import { hiddenUntil, hiddenUntilText, isVisibleNow } from '@/lib/hide-timer';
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
  const { hide, show, busy } = useSharingToggle();
  const ghost = !location || !isVisibleNow(location);
  const hidden = location ? hiddenUntil(location) : null;
  const hiddenText = hiddenUntilText(hidden);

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
          title={t('meMenu.ghostTurnOff')}
          leading={<GhostToggleIcon size={24} color={theme.text} on />}
          trailing={
            hiddenText ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {t('hide.until', { time: hiddenText })}
              </ThemedText>
            ) : undefined
          }
          accessibilityLabel={t('meMenu.ghostTurnOff')}
          onPress={() => {
            onClose();
            void show(hidden);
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
            title={t('meMenu.ghostTurnOn')}
            leading={<GhostToggleIcon size={24} color={theme.text} on={false} />}
            onPress={
              busy
                ? undefined
                : () => {
                    onClose();
                    void hide();
                  }
            }
          />
        </>
      )}
    </Popover>
  );
}
