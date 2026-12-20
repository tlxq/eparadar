import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { FormSheet } from '@/components/form-sheet';
import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { SkeletonList } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { AvatarSize, Spacing } from '@/constants/theme';
import { friendProfile, sortByName } from '@/features/friends/api';
import { useFriends } from '@/features/friends/hooks';
import { useInviteToMeetup } from '@/features/meetups/hooks';
import { useTheme } from '@/hooks/use-theme';
import { useUserId } from '@/hooks/use-user-id';
import { loadError, t } from '@/i18n';

type InviteMeetupSheetProps = {
  meetupId: string;
  invitedIds: string[];
  justCreated?: boolean;
  onClose: () => void;
};

export function InviteMeetupSheet({
  meetupId,
  invitedIds,
  justCreated = false,
  onClose,
}: InviteMeetupSheetProps) {
  const theme = useTheme();
  const userId = useUserId();
  const { data: friends, isLoading, isError, refetch } = useFriends();
  const invite = useInviteToMeetup(meetupId);
  const [selected, setSelected] = useState<string[]>([]);

  const candidates = useMemo(() => {
    if (!friends || !userId) return [];
    const already = new Set(invitedIds);
    return sortByName(friends, userId)
      .map((friendship) => friendProfile(friendship, userId))
      .filter((profile) => !already.has(profile.id));
  }, [friends, userId, invitedIds]);

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  async function send() {
    if (selected.length === 0 || invite.isPending) return;
    try {
      await invite.mutateAsync(selected);
      onClose();
    } catch {}
  }

  return (
    <FormSheet
      title={t('meetupInvite.button')}
      onClose={onClose}
      gap="two"
      action={{
        label: t('meetupInvite.send'),
        onPress: send,
        loading: invite.isPending,
        disabled: selected.length === 0,
      }}
    >
      <ThemedText type="small" themeColor="textSecondary">
        {t(justCreated ? 'meetupInvite.whoCreated' : 'meetupInvite.who')}
      </ThemedText>
      {isLoading ? (
        <SkeletonList rows={4} />
      ) : isError ? (
        <ErrorState message={loadError('friends')} onRetry={refetch} />
      ) : !friends?.length ? (
        <EmptyState
          icon="users"
          title={t('friends.emptyTitle')}
          message={t('meetupInvite.noFriendsMessage')}
        />
      ) : candidates.length === 0 ? (
        <EmptyState
          icon="check-circle"
          title={t('meetupInvite.allInvitedTitle')}
          message={t('meetupInvite.allInvitedMessage')}
        />
      ) : (
        <>
          <ThemedText type="smallBold">
            {t('meetupInvite.selected', { count: selected.length })}
          </ThemedText>
          <View style={styles.list}>
            {candidates.map((profile) => {
              const on = selected.includes(profile.id);
              return (
                <ListRow
                  key={profile.id}
                  title={profile.display_name}
                  leading={
                    <Avatar
                      name={profile.display_name}
                      avatarPath={profile.avatar_url}
                      size={AvatarSize.compact}
                    />
                  }
                  trailing={
                    <Icon
                      name={on ? 'check-circle' : 'circle'}
                      size={24}
                      filled={on}
                      color={on ? theme.brandOnSurface : theme.textSecondary}
                    />
                  }
                  accessibilityLabel={t(on ? 'newChat.removeName' : 'words.selectName', {
                    name: profile.display_name,
                  })}
                  onPress={() => toggle(profile.id)}
                />
              );
            })}
          </View>
        </>
      )}
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.one },
});
