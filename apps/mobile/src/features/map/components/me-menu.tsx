import { StyleSheet, useWindowDimensions } from 'react-native';

import { GhostToggleIcon } from '@/components/ghost-toggle-icon';
import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { Popover } from '@/components/popover';
import { ThemedText } from '@/components/themed-text';
import { MapControl, Spacing } from '@/constants/theme';
import { useFriends } from '@/features/friends/hooks';
import { useSharingToggle } from '@/features/map/use-sharing-toggle';
import { useTheme } from '@/hooks/use-theme';
import type { DbRow } from '@/lib/db-types';
import { hiddenUntil, hiddenUntilText, visibilityOf } from '@/lib/hide-timer';
import { ON_WEB } from '@/lib/platform';
import { t } from '@/i18n';

type MeMenuProps = {
  visible: boolean;
  location: DbRow<'locations'> | null | undefined;
  anchor: { x: number; y: number } | null;
  top?: number;
  onClose: () => void;
  onStatus: () => void;
};

const MENU_WIDTH = 280;
const PIN_GAP = Spacing.four;

export function MeMenu({ visible, location, anchor, top, onClose, onStatus }: MeMenuProps) {
  const theme = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const { hide, show, busy } = useSharingToggle();
  const friendCount = useFriends().data?.length ?? 0;
  const visibility = visibilityOf(location);
  const ghost = visibility === 'hidden';
  const hidden = location ? hiddenUntil(location) : null;
  const hiddenText = hiddenUntilText(hidden);
  const whoSees = ghost
    ? hiddenText
      ? t('hide.until', { time: hiddenText })
      : t('meMenu.nobodySees')
    : visibility === 'unknown'
      ? t('meMenu.unknownHint')
      : friendCount === 0
        ? t('meMenu.noPolareYet')
        : t(ON_WEB ? 'meMenu.whoSeesWeb' : 'meMenu.whoSees', { count: friendCount });

  const centre = anchor?.x ?? screenWidth / 2;
  const offset = Math.min(
    Math.max(centre - MENU_WIDTH / 2, MapControl.edge),
    screenWidth - MENU_WIDTH - MapControl.edge,
  );

  return (
    <Popover
      visible={visible}
      onClose={onClose}
      top={top}
      above={top === undefined ? (anchor?.y ?? 0) - PIN_GAP : undefined}
      side="left"
      offset={top === undefined ? offset : MapControl.edge}
      width={MENU_WIDTH}
      testID="me-menu"
    >
      <ThemedText
        type="small"
        themeColor="textSecondary"
        style={styles.whoSees}
        testID="me-menu-who-sees"
      >
        {whoSees}
      </ThemedText>
      {ghost ? (
        <ListRow
          title={t('meMenu.ghostTurnOff')}
          leading={<GhostToggleIcon size={24} color={theme.text} on />}
          accessibilityLabel={t('meMenu.ghostTurnOff')}
          onPress={() => {
            onClose();
            void show(hidden);
          }}
        />
      ) : (
        <>
          {visibility === 'visible' ? (
            <ListRow
              title={location?.status_text ? t('meMenu.status') : t('meMenu.setStatus')}
              leading={<Icon name="chat-circle-dots" size={24} color={theme.text} />}
              trailing={
                location?.status_text ? (
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    {location.status_text}
                  </ThemedText>
                ) : undefined
              }
              onPress={() => {
                onClose();
                onStatus();
              }}
            />
          ) : null}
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

const styles = StyleSheet.create({
  whoSees: { paddingHorizontal: Spacing.one },
});
