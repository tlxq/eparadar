import { useWindowDimensions } from 'react-native';

import { ListRow } from '@/components/list-row';
import { Popover } from '@/components/popover';
import { ThemedText } from '@/components/themed-text';
import { MapControl, Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { HOUR_MS, timeAgo } from '@/lib/time';

export const STATUS_LIFETIME_MS = HOUR_MS;

type CardFriend = {
  id: string;
  label: string;
  status: string | null;
  statusExpiresAt: number | null;
};

type FriendStatusCardProps = {
  friend: CardFriend | null;
  anchor: { x: number; y: number; at: number } | null;
  onClose: () => void;
  onOpenProfile: (id: string) => void;
};

const CARD_WIDTH = 280;
const PIN_GAP = Spacing.four;

export function hasActiveStatus(friend: Pick<CardFriend, 'status' | 'statusExpiresAt'>): boolean {
  return !!friend.status && !!friend.statusExpiresAt && friend.statusExpiresAt > Date.now();
}

export function FriendStatusCard({
  friend,
  anchor,
  onClose,
  onOpenProfile,
}: FriendStatusCardProps) {
  const { width: screenWidth } = useWindowDimensions();
  const visible = !!friend && !!anchor && hasActiveStatus(friend);
  const setAt = friend?.statusExpiresAt ? friend.statusExpiresAt - STATUS_LIFETIME_MS : 0;
  const ago = timeAgo(Math.max(0, (anchor?.at ?? 0) - setAt));

  const centre = anchor?.x ?? screenWidth / 2;
  const offset = Math.min(
    Math.max(centre - CARD_WIDTH / 2, MapControl.edge),
    screenWidth - CARD_WIDTH - MapControl.edge,
  );

  return (
    <Popover
      visible={visible}
      onClose={onClose}
      above={(anchor?.y ?? 0) - PIN_GAP}
      side="left"
      offset={offset}
      width={CARD_WIDTH}
      testID="friend-status-card"
    >
      {friend ? (
        <ListRow
          title={friend.label}
          subtitle={friend.status}
          trailing={
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {ago}
            </ThemedText>
          }
          accessibilityLabel={`${friend.label}, ${friend.status}, ${ago}`}
          accessibilityHint={t('friendCard.hint')}
          onPress={() => {
            onClose();
            onOpenProfile(friend.id);
          }}
        />
      ) : null}
    </Popover>
  );
}
