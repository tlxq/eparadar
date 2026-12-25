import { Icon } from '@/components/icon';
import { StyleSheet, View } from 'react-native';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { DropdownButton } from '@/components/dropdown-menu';
import { IconButton } from '@/components/icon-button';
import { ListRow } from '@/components/list-row';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { AvatarSize, Spacing } from '@/constants/theme';
import { useStartChat } from '@/features/chat/use-start-chat';
import { useUndoableRemoval } from '@/features/friends/use-undoable-removal';
import { useAcceptFriendRequest, useDeclineFriendRequest } from '@/features/friends/hooks';
import { useFriendLocations } from '@/features/map/hooks';
import { useTheme } from '@/hooks/use-theme';
import { useModerationItems } from '@/features/moderation/use-moderation-items';
import { friendProfile, removeFriend, type Friendship } from '@/features/friends/api';
import { queryKeys } from '@/lib/query-keys';
import { openProfile } from '@/store/person-sheet';
import { t } from '@/i18n';

export function RequestRow({ request }: { request: Friendship }) {
  const requester = request.requester;
  const accept = useAcceptFriendRequest();
  const declineRequest = useDeclineFriendRequest();
  const moderationItems = useModerationItems();

  function decline() {
    declineRequest({ requestId: request.id, name: requester.display_name });
  }

  return (
    <ListRow
      title={requester.display_name}
      subtitle={`@${requester.username}`}
      onPress={() => openProfile(requester.id)}
      leading={
        <Avatar
          name={requester.display_name}
          avatarPath={requester.avatar_url}
          size={AvatarSize.list}
        />
      }
      action={
        <DropdownButton
          variant="plain"
          accessibilityLabel={t('common.moreFor', { name: requester.display_name })}
          items={moderationItems({
            report: {
              type: 'profile',
              id: requester.id,
              userId: requester.id,
              name: requester.display_name,
            },
          })}
        />
      }
      extra={
        <View style={styles.requestActions}>
          <Button
            label={t('words.accept')}
            size="sm"
            loading={accept.isPending}
            onPress={() => accept.mutate({ requestId: request.id, name: requester.display_name })}
          />
          <Button
            label={t('words.decline')}
            size="sm"
            variant="secondary"
            disabled={accept.isPending}
            accessibilityLabel={t('friends.declineName', { name: requester.display_name })}
            onPress={decline}
          />
        </View>
      }
    />
  );
}

export function OutgoingRequestRow({
  request,
  myUserId,
}: {
  request: Friendship;
  myUserId: string;
}) {
  const addressee = request.addressee;
  const removeWithUndo = useUndoableRemoval(queryKeys.outgoingRequests(myUserId));

  function cancel() {
    removeWithUndo({
      id: request.id,
      message: t('friends.requestRemoved', { name: addressee.display_name }),
      commit: () => removeFriend(request.id),
      errorMessage: t('friends.cancelFailed'),
    });
  }

  return (
    <ListRow
      title={addressee.display_name}
      subtitle={`@${addressee.username}`}
      onPress={() => openProfile(addressee.id)}
      leading={
        <Avatar
          name={addressee.display_name}
          avatarPath={addressee.avatar_url}
          size={AvatarSize.list}
        />
      }
      action={
        <Button
          label={t('common.cancel')}
          size="sm"
          variant="secondary"
          accessibilityLabel={t('friends.cancelRequestTo', { name: addressee.display_name })}
          onPress={cancel}
        />
      }
    />
  );
}

export function FriendRow({ friendship, myUserId }: { friendship: Friendship; myUserId: string }) {
  const friend = friendProfile(friendship, myUserId);
  const moderationItems = useModerationItems();
  const { startChat, busy } = useStartChat();
  const removeWithUndo = useUndoableRemoval();
  const theme = useTheme();
  const { data: locations } = useFriendLocations();
  const onMap = !!locations?.some((l) => l.user_id === friend.id);

  function remove() {
    removeWithUndo({
      id: friendship.id,
      message: t('friends.removed', { name: friend.display_name }),
      commit: () => removeFriend(friendship.id),
      errorMessage: t('friends.removeFailed'),
    });
  }

  return (
    <ListRow
      title={friend.display_name}
      subtitle={`@${friend.username}`}
      onPress={() => openProfile(friend.id)}
      accessibilityLabel={
        onMap ? `${friend.display_name}, ${t('friends.onMap')}` : friend.display_name
      }
      extra={
        onMap ? (
          <View style={styles.onMap}>
            <Icon name="map-pin" size={16} color={theme.brandOnSurface} />
            <ThemedText type="caption" themeColor="brandOnSurface">
              {t('friends.onMap')}
            </ThemedText>
          </View>
        ) : null
      }
      leading={
        <Avatar name={friend.display_name} avatarPath={friend.avatar_url} size={AvatarSize.list} />
      }
      action={
        <View style={styles.actions}>
          <IconButton
            icon="chat-circle"
            accessibilityLabel={t('friends.chatWith', { name: friend.display_name })}
            disabled={busy}
            onPress={() => startChat(friend.id)}
          />
          <DropdownButton
            variant="plain"
            accessibilityLabel={t('common.moreFor', { name: friend.display_name })}
            items={[
              {
                label: t('friends.remove'),
                icon: 'user-minus',
                destructive: true,
                onPress: remove,
              },
              ...moderationItems({
                report: {
                  type: 'profile',
                  id: friend.id,
                  userId: friend.id,
                  name: friend.display_name,
                },
              }),
            ]}
          />
        </View>
      }
    />
  );
}

export function FriendsSkeleton() {
  return (
    <View style={styles.skeleton}>
      {[0, 1, 2].map((key) => (
        <View key={key} style={styles.skeletonRow}>
          <Skeleton width={AvatarSize.list} height={AvatarSize.list} radius={AvatarSize.list / 2} />
          <View style={styles.skeletonLines}>
            <Skeleton width="45%" />
            <Skeleton width="30%" />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  onMap: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  requestActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  skeleton: { paddingHorizontal: Spacing.three, gap: Spacing.four, paddingTop: Spacing.two },
  skeletonRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  skeletonLines: { flex: 1, gap: Spacing.two },
});
