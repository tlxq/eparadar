import { useMemo, useState } from 'react';
import { Icon } from '@/components/icon';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Loader } from '@/components/loader';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { FormScreen } from '@/components/form-screen';
import { ListRow } from '@/components/list-row';
import { SkeletonList } from '@/components/skeleton';
import { SearchField } from '@/components/search-field';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { loadError, t } from '@/i18n';
import { AvatarSize, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { createConversation } from '@/features/chat/api';
import { friendProfile } from '@/features/friends/api';
import { getErrorMessage } from '@/lib/errors';
import { maybeRequestNotificationPermission } from '@/lib/push-notifications';
import { queryKeys } from '@/lib/query-keys';
import { useFriends } from '@/features/friends/hooks';
import { useUserId } from '@/hooks/use-user-id';

type FriendProfile = ReturnType<typeof friendProfile>;

export default function NewChatScreen() {
  const theme = useTheme();
  const { group } = useLocalSearchParams<{ group?: string }>();
  const groupMode = group === '1';
  const userId = useUserId();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<FriendProfile[]>([]);
  const [groupName, setGroupName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: friendships, isLoading, isError, refetch } = useFriends();

  const friends = useMemo(
    () =>
      (friendships ?? [])
        .map((friendship) => friendProfile(friendship, userId!))
        .sort((a, b) => a.display_name.localeCompare(b.display_name, 'sv')),
    [friendships, userId],
  );

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return friends;
    return friends.filter(
      (friend) =>
        friend.display_name.toLowerCase().includes(needle) ||
        friend.username.toLowerCase().includes(needle),
    );
  }, [friends, query]);

  function toggleSelected(user: FriendProfile) {
    setSelected((current) =>
      current.some((u) => u.id === user.id)
        ? current.filter((u) => u.id !== user.id)
        : [...current, user],
    );
  }

  const mutation = useMutation({
    mutationFn: (otherUserIds: string[]) =>
      createConversation({
        otherUserIds,
        groupName: otherUserIds.length > 1 ? groupName.trim() || null : null,
      }),
    onSuccess: (conversationId) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
      router.replace(`/chat/${conversationId}`);
      if (userId) maybeRequestNotificationPermission(userId, 'chat');
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  return (
    <FormScreen
      title={groupMode ? t('newChat.newGroup') : t('chatList.newChat')}
      footer={
        groupMode ? (
          <>
            {selected.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chips}
              >
                {selected.map((user) => (
                  <Chip
                    key={user.id}
                    label={user.display_name}
                    selected={false}
                    accessibilityLabel={t('newChat.removeName', { name: user.display_name })}
                    onPress={() => toggleSelected(user)}
                    leading={
                      <Avatar name={user.display_name} avatarPath={user.avatar_url} size={24} />
                    }
                    trailing={<Icon name="x" size={16} color={theme.textSecondary} />}
                  />
                ))}
              </ScrollView>
            ) : null}
            <TextField
              label={t('newChat.groupName')}
              value={groupName}
              onChangeText={setGroupName}
              optional
              maxLength={40}
            />
            {error ? <ThemedText type="error">{error}</ThemedText> : null}
            {selected.length < 2 ? (
              <ThemedText type="small" themeColor="textSecondary">
                {t('newChat.pickTwo')}
              </ThemedText>
            ) : null}
            <Button
              label={t('newChat.createGroup')}
              onPress={() => mutation.mutate(selected.map((u) => u.id))}
              loading={mutation.isPending}
              disabled={selected.length < 2}
            />
          </>
        ) : error ? (
          <ThemedText type="error">{error}</ThemedText>
        ) : null
      }
    >
      {friends.length > 5 ? (
        <SearchField
          label={t('newChat.to')}
          placeholder={t('words.searchFriends')}
          value={query}
          onChangeText={setQuery}
        />
      ) : null}
      {isLoading ? (
        <SkeletonList style={styles.skeleton} />
      ) : isError ? (
        <ErrorState message={loadError('friends')} onRetry={refetch} />
      ) : friends.length === 0 ? (
        <EmptyState
          icon="users"
          title={t('friends.emptyTitle')}
          message={t('newChat.emptyMessage')}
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
          {groupMode || query.trim() || friends.length < 2 ? null : (
            <ListRow
              title={t('newChat.newGroup')}
              leading={
                <View style={[styles.groupIcon, { backgroundColor: theme.backgroundElement }]}>
                  <Icon name="users" size={24} color={theme.text} />
                </View>
              }
              onPress={() => router.push({ pathname: '/chat/new', params: { group: '1' } })}
            />
          )}
          {results.map((item) => {
            const leading = (
              <Avatar
                name={item.display_name}
                avatarPath={item.avatar_url}
                size={AvatarSize.compact}
              />
            );
            if (!groupMode) {
              const starting = mutation.isPending && mutation.variables?.[0] === item.id;
              return (
                <ListRow
                  key={item.id}
                  title={item.display_name}
                  subtitle={`@${item.username}`}
                  leading={leading}
                  trailing={starting ? <Loader /> : undefined}
                  onPress={() => {
                    if (mutation.isPending) return;
                    setError(null);
                    mutation.mutate([item.id]);
                  }}
                />
              );
            }
            const isSelected = selected.some((u) => u.id === item.id);
            return (
              <ListRow
                key={item.id}
                title={item.display_name}
                subtitle={`@${item.username}`}
                leading={leading}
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
                    ? t('words.deselectName', { name: item.display_name })
                    : t('words.selectName', { name: item.display_name })
                }
                onPress={() => toggleSelected(item)}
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
  chips: { gap: Spacing.two },
  groupIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  results: { marginHorizontal: -Spacing.three },
});
