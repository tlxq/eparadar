import { useEffect, useMemo, useState } from 'react';
import { Icon } from '@/components/icon';
import { router } from 'expo-router';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';

import { BrandRefreshControl } from '@/components/brand-refresh-control';
import { ActionSheet, type SheetAction } from '@/components/action-sheet';

import { Avatar } from '@/components/avatar';
import { ConversationAvatar } from '@/components/conversation-avatar';
import { EmptyState } from '@/components/empty-state';
import { IconButton } from '@/components/icon-button';
import { Fab } from '@/components/fab';
import { ListRow } from '@/components/list-row';
import { ScreenBackground } from '@/components/screen-background';
import { ScreenHeader } from '@/components/screen-header';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { loadError, t } from '@/i18n';
import { Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useTabContentStyle } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';
import {
  conversationTitle,
  markConversationRead,
  memberName,
  type Conversation,
} from '@/features/chat/api';
import { isMuted, isUnread, readersOf } from '@/lib/chat-state';
import { HIDE_CARET } from '@/lib/app-env';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { showToast } from '@/store/toast';
import {
  confirmClearChat,
  confirmLeaveGroup,
  muteConversation,
  muteItem,
} from '@/features/chat/actions';
import { MuteSheet } from '@/features/chat/components/mute-sheet';
import { formatChatTimestamp } from '@/lib/time';
import { activeTypists, typingLabel, useTypingStore } from '@/store/typing';
import { useConversations } from '@/features/chat/hooks';
import { useUserId } from '@/hooks/use-user-id';
import { ErrorState } from '@/components/error-state';
import { useQueryErrorToast } from '@/hooks/use-query-error-toast';
import { usePullRefresh } from '@/hooks/use-pull-refresh';

function previewText(conversation: Conversation, myUserId: string) {
  const lastMessage = conversation.messages?.[0];
  if (!lastMessage) return conversation.is_group ? t('chatList.groupCreated') : t('chatList.sayHi');
  const text =
    lastMessage.body.trim() || (lastMessage.post_id ? t('words.sharedPost') : t('words.photo'));
  if (lastMessage.sender_id === myUserId) return t('chatList.fromYou', { text });
  if (!conversation.is_group) return text;
  const sender = conversation.conversation_members.find(
    (member) => member.user_id === lastMessage.sender_id,
  );
  const firstName = sender?.profiles?.display_name.split(' ')[0];
  return firstName ? t('chatList.fromName', { name: firstName, text }) : text;
}

function RowMeta({ conversation, myUserId }: { conversation: Conversation; myUserId: string }) {
  const theme = useTheme();
  const lastMessage = conversation.messages?.[0];
  if (!lastMessage) return null;
  const unread = isUnread(conversation, myUserId);
  const muted = isMuted(conversation);
  const seenBy =
    !conversation.is_group && lastMessage.sender_id === myUserId
      ? readersOf(conversation, lastMessage, myUserId)[0]
      : undefined;

  return (
    <View style={styles.meta}>
      <View style={styles.metaTop}>
        {muted ? (
          <View accessible accessibilityLabel={t('words.muted')}>
            <Icon name="bell-slash" size={16} color={theme.textSecondary} />
          </View>
        ) : null}
        <ThemedText
          type="caption"
          themeColor={unread && !muted ? 'brandOnSurface' : 'textSecondary'}
          style={unread && styles.metaStrong}
        >
          {formatChatTimestamp(lastMessage.created_at)}
        </ThemedText>
      </View>
      {unread ? (
        <View
          accessibilityLabel={t('chatList.unread')}
          style={[styles.unreadDot, { backgroundColor: muted ? theme.textSecondary : theme.brand }]}
        />
      ) : seenBy ? (
        <View accessibilityLabel={t('chatList.seenBy', { name: memberName(seenBy) })}>
          <Avatar
            name={memberName(seenBy)}
            avatarPath={seenBy.profiles?.avatar_url ?? null}
            size={16}
          />
        </View>
      ) : (
        <View style={styles.metaSpacer} />
      )}
    </View>
  );
}

function ChatListSkeleton() {
  return (
    <View style={styles.skeleton}>
      {[0, 1, 2, 3].map((key) => (
        <View key={key} style={styles.skeletonRow}>
          <Skeleton width={52} height={52} radius={26} />
          <View style={styles.skeletonLines}>
            <Skeleton width="40%" />
            <Skeleton width="70%" />
          </View>
        </View>
      ))}
    </View>
  );
}

function useTicker(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}

export default function ChatListScreen() {
  const theme = useTheme();
  const typingByConversation = useTypingStore((state) => state.byConversation);
  const anyTyping = Object.values(typingByConversation).some(
    (typists) => Object.keys(typists).length > 0,
  );
  const now = useTicker(anyTyping);
  const userId = useUserId();
  const queryClient = useQueryClient();
  const contentStyle = useTabContentStyle({ fab: true });
  const [query, setQuery] = useState('');
  const [menuFor, setMenuFor] = useState<Conversation | null>(null);
  const [muteFor, setMuteFor] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useConversations();

  const pull = usePullRefresh(refetch);

  useQueryErrorToast(isError && !!data, t('chatList.loadFailed'), refetch);

  const conversations = useMemo(() => {
    const all = data ?? [];
    const needle = query.trim().toLocaleLowerCase('sv-SE');
    if (!needle || !userId) return all;
    return all.filter((conversation) =>
      conversationTitle(conversation, userId).toLocaleLowerCase('sv-SE').includes(needle),
    );
  }, [data, query, userId]);

  const hasAny = (data?.length ?? 0) > 0;

  async function markRead(conversation: Conversation) {
    try {
      await markConversationRead(conversation.id);
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
    } finally {
      queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
    }
  }

  const menuActions: SheetAction[] = menuFor
    ? [
        muteItem(
          isMuted(menuFor),
          () => setMuteFor(menuFor.id),
          () => muteConversation(queryClient, userId, menuFor.id, null),
        ),
        ...(userId && isUnread(menuFor, userId)
          ? [
              {
                label: t('chatList.markRead'),
                icon: 'checks' as const,
                onPress: () => markRead(menuFor),
              },
            ]
          : []),
        ...(menuFor.is_group
          ? [
              {
                label: t('words.leaveGroup'),
                icon: 'sign-out' as const,
                destructive: true,
                onPress: () =>
                  confirmLeaveGroup(
                    queryClient,
                    userId,
                    menuFor.id,
                    conversationTitle(menuFor, userId!),
                  ),
              },
            ]
          : [
              {
                label: t('words.clearChat'),
                icon: 'trash' as const,
                destructive: true,
                onPress: () => confirmClearChat(queryClient, userId, menuFor.id),
              },
            ]),
      ]
    : [];

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const title = conversationTitle(item, userId!);
            const unread = isUnread(item, userId!);
            const typing = typingLabel(
              activeTypists(typingByConversation[item.id], userId, now),
              item.is_group,
            );
            return (
              <ListRow
                title={title}
                subtitle={typing ?? previewText(item, userId!)}
                subtitleColor={typing ? 'brandOnSurface' : undefined}
                emphasized={unread}
                accessibilityLabel={unread ? t('chatList.rowUnread', { title }) : title}
                accessibilityHint={t('chatList.rowHint')}
                leading={<ConversationAvatar conversation={item} myUserId={userId!} size={52} />}
                trailing={<RowMeta conversation={item} myUserId={userId!} />}
                onPress={() => router.push(`/chat/${item.id}`)}
                onLongPress={() => {
                  setMenuFor(item);
                }}
              />
            );
          }}
          contentContainerStyle={contentStyle}
          refreshControl={
            <BrandRefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} />
          }
          ListHeaderComponent={
            <>
              <ScreenHeader root title={t('chatList.title')} />
              <View style={styles.headerBlock}>
                {hasAny ? (
                  <View style={[styles.search, { backgroundColor: theme.backgroundElement }]}>
                    <Icon name="magnifying-glass" size={20} color={theme.textSecondary} />
                    <TextInput
                      value={query}
                      onChangeText={setQuery}
                      placeholder={t('chatList.search')}
                      placeholderTextColor={theme.textSecondary}
                      accessibilityLabel={t('chatList.search')}
                      caretHidden={HIDE_CARET}
                      returnKeyType="search"
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={[styles.searchInput, { color: theme.text }]}
                    />
                    {query ? (
                      <IconButton
                        icon="x-circle"
                        variant="plain"
                        size={32}
                        accessibilityLabel={t('common.clearSearch')}
                        onPress={() => setQuery('')}
                      />
                    ) : null}
                  </View>
                ) : null}
              </View>
            </>
          }
          ListEmptyComponent={
            isLoading ? (
              <ChatListSkeleton />
            ) : isError ? (
              <ErrorState message={loadError('chats')} onRetry={refetch} />
            ) : hasAny ? (
              <EmptyState
                icon="magnifying-glass"
                title={t('chatList.noMatchTitle')}
                message={t('chatList.noMatchMessage', { query: query.trim() })}
                action={{ label: t('common.clearSearch'), onPress: () => setQuery('') }}
              />
            ) : (
              <EmptyState
                icon="chats-circle"
                title={t('chatList.emptyTitle')}
                message={t('chatList.emptyMessage')}
                action={{
                  label: t('chatList.newChat'),
                  icon: 'plus',
                  onPress: () => router.push('/chat/new'),
                }}
              />
            )
          }
        />
      </SafeAreaView>
      <Fab
        icon="plus"
        accessibilityLabel={t('chatList.newChat')}
        onPress={() => router.push('/chat/new')}
      />
      <ActionSheet
        visible={!!menuFor}
        title={menuFor && userId ? conversationTitle(menuFor, userId) : undefined}
        onClose={() => setMenuFor(null)}
        actions={menuActions}
      />
      <MuteSheet conversationId={muteFor} onClose={() => setMuteFor(null)} />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  headerBlock: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
  },
  searchInput: {
    flex: 1,
    ...Typography.input,
    paddingVertical: Spacing.two,
  },
  meta: { alignItems: 'flex-end', gap: Spacing.one, minWidth: 40 },
  metaTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  metaStrong: { fontFamily: Fonts.inter.bold },
  unreadDot: { width: 12, height: 12, borderRadius: Radius.pill },
  metaSpacer: { height: 16 },
  skeleton: { paddingHorizontal: Spacing.three, gap: Spacing.four, paddingTop: Spacing.two },
  skeletonRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  skeletonLines: { flex: 1, gap: Spacing.two },
});
