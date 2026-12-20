import { useMemo, useState } from 'react';
import { Icon } from '@/components/icon';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { FormScreen } from '@/components/form-screen';
import { ListRow } from '@/components/list-row';
import { SkeletonList } from '@/components/skeleton';
import { SearchField } from '@/components/search-field';
import { ThemedText } from '@/components/themed-text';
import { loadError, t } from '@/i18n';
import { AvatarSize, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useUserId } from '@/hooks/use-user-id';
import { addConversationMembers } from '@/features/chat/api';
import { friendProfile } from '@/features/friends/api';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { showToast } from '@/store/toast';
import { useConversation } from '@/features/chat/hooks';
import { useFriends } from '@/features/friends/hooks';

type FriendProfile = ReturnType<typeof friendProfile>;

function addedToast(people: FriendProfile[]) {
  const names = people.map((person) => person.display_name.split(' ')[0]);
  if (names.length === 1) return t('addMembers.addedOne', { name: names[0] });
  return t('addMembers.addedMany', {
    names: names.slice(0, -1).join(', '),
    last: names[names.length - 1],
  });
}

export default function AddMembersScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<FriendProfile[]>([]);
  const [error, setError] = useState<string | null>(null);

  const { data: conversation } = useConversation(id);
  const { data: friendships, isLoading, isError, refetch } = useFriends();

  const candidates = useMemo(() => {
    const memberIds = new Set(
      (conversation?.conversation_members ?? []).map((member) => member.user_id),
    );
    return (friendships ?? [])
      .map((friendship) => friendProfile(friendship, userId!))
      .filter((friend) => !memberIds.has(friend.id))
      .sort((a, b) => a.display_name.localeCompare(b.display_name, 'sv'));
  }, [conversation, friendships, userId]);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return candidates;
    return candidates.filter(
      (friend) =>
        friend.display_name.toLowerCase().includes(needle) ||
        friend.username.toLowerCase().includes(needle),
    );
  }, [candidates, query]);

  function toggle(friend: FriendProfile) {
    setSelected((current) =>
      current.some((person) => person.id === friend.id)
        ? current.filter((person) => person.id !== friend.id)
        : [...current, friend],
    );
  }

  const mutation = useMutation({
    mutationFn: () =>
      addConversationMembers(
        id!,
        selected.map((person) => person.id),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.conversation(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
      showToast({ tone: 'success', message: addedToast(selected) });
      router.back();
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const count = selected.length;

  return (
    <FormScreen
      title={t('words.addMembers')}
      footer={
        <>
          {error ? <ThemedText type="error">{error}</ThemedText> : null}
          <Button
            label={count === 0 ? t('words.add') : t('addMembers.addCount', { count })}
            onPress={() => mutation.mutate()}
            loading={mutation.isPending}
            disabled={count === 0 || !id}
          />
        </>
      }
    >
      <ThemedText type="small" themeColor="textSecondary">
        {t('addMembers.note')}
      </ThemedText>
      {candidates.length > 5 ? (
        <SearchField
          label={t('addMembers.search')}
          placeholder={t('words.searchFriends')}
          value={query}
          onChangeText={setQuery}
        />
      ) : null}
      {isLoading || !conversation ? (
        <SkeletonList style={styles.skeleton} />
      ) : isError ? (
        <ErrorState message={loadError('friends')} onRetry={refetch} />
      ) : candidates.length === 0 ? (
        <EmptyState
          icon="users"
          title={t('addMembers.emptyTitle')}
          message={t('addMembers.emptyMessage')}
          action={{
            label: t('words.addFriend'),
            icon: 'user-plus',
            onPress: () => router.replace('/friends/add'),
          }}
        />
      ) : results.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {t('words.noOneFound')}
        </ThemedText>
      ) : (
        <View style={styles.results}>
          {results.map((friend) => {
            const isSelected = selected.some((person) => person.id === friend.id);
            return (
              <ListRow
                key={friend.id}
                title={friend.display_name}
                subtitle={`@${friend.username}`}
                leading={
                  <Avatar
                    name={friend.display_name}
                    avatarPath={friend.avatar_url}
                    size={AvatarSize.compact}
                  />
                }
                trailing={
                  <Icon
                    name={isSelected ? 'check-circle' : 'circle'}
                    filled={isSelected}
                    size={24}
                    color={isSelected ? theme.brandOnSurface : theme.border}
                  />
                }
                accessibilityLabel={
                  isSelected
                    ? t('words.deselectName', { name: friend.display_name })
                    : t('words.selectName', { name: friend.display_name })
                }
                onPress={() => toggle(friend)}
              />
            );
          })}
        </View>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  skeleton: { paddingHorizontal: 0 },
  results: { marginHorizontal: -Spacing.three },
});
