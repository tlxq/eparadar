import { useEffect, useRef, useState, type ComponentRef } from 'react';
import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useIsFocused } from 'expo-router/react-navigation';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { ActionSheet, type SheetAction } from '@/components/action-sheet';
import { DropdownButton } from '@/components/dropdown-menu';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Composer } from '@/components/composer';
import { EmojiPicker } from '@/components/emoji-picker';
import { ConversationAvatar } from '@/components/conversation-avatar';
import { IconButton } from '@/components/icon-button';
import { ImageViewer, useImageViewer } from '@/components/image-viewer';
import { KeyboardAvoider } from '@/components/keyboard-avoider';
import { ScreenBackground } from '@/components/screen-background';
import { ErrorState } from '@/components/error-state';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useMotion } from '@/hooks/use-motion';
import { useRealtimeTable } from '@/hooks/use-realtime-table';
import {
  markConversationRead,
  MAX_MESSAGE_LENGTH,
  sendMessage,
  toggleReaction,
  unsendMessage,
  type Message,
} from '@/features/chat/api';
import { getErrorMessage } from '@/lib/errors';
import { uploadChatImage } from '@/lib/image-upload';
import { conversationTitle, readersOf } from '@/lib/chat-state';
import { queryKeys } from '@/lib/query-keys';
import { sendStoppedTyping, sendTyping } from '@/lib/typing';
import { ScreenHeader } from '@/components/screen-header';
import { openPerson } from '@/store/person-sheet';
import { haptic } from '@/lib/haptics';
import { randomId } from '@/lib/random-id';
import { showToast, showUndoToast } from '@/store/toast';
import { activeTypists, TYPING_TTL_MS, typingLabel, useTypingStore } from '@/store/typing';
import { useProfile } from '@/hooks/use-profile';
import { useConversation, useFailedDrafts, useIsMuted, useMessages } from '@/features/chat/hooks';
import {
  confirmClearChat,
  confirmLeaveGroup,
  muteConversation,
  muteItem,
} from '@/features/chat/actions';
import { MuteSheet } from '@/features/chat/components/mute-sheet';
import { useUserId } from '@/hooks/use-user-id';
import { pickImage, type ImageSource } from '@/lib/pick-image';
import { PhotoSource } from '@/lib/photo-source';
import { QUICK_REACTION } from '@/constants/reactions';
import { MessageBubble, TypingBubble } from '@/features/chat/components/message-bubble';
import { ReplyBar } from '@/features/chat/components/reply-bar';
import { canReplyTo, toQuote } from '@/features/chat/reply';
import { ReadReceipt } from '@/features/chat/components/read-receipt';
import { buildImageDraft, deliverDraft } from '@/features/chat/image-draft';
import { ImagePreview } from '@/features/chat/components/image-preview';
import { ReactorsSheet } from '@/components/reactors-sheet';
import { reactorsOfMessage } from '@/features/chat/reactors';
import { loadError, t } from '@/i18n';
import { confirmDestructive } from '@/lib/confirm';
import { openReport } from '@/store/report-sheet';
import {
  messageReportTarget,
  useModerationItems,
} from '@/features/moderation/use-moderation-items';
const LOADING_BUBBLES = [
  { width: '55%', mine: false },
  { width: '40%', mine: true },
  { width: '65%', mine: false },
  { width: '35%', mine: true },
] as const;

const VIEWER_CLOSE_MS = 250;

const HIGHLIGHT_MS = 1500;

const SCROLL_RETRY_MS = 100;

export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const moderationItems = useModerationItems();
  const listRef = useRef<FlatList<Message>>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const jumpingRef = useRef(false);
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { reduced } = useMotion();
  const [reply, setReply] = useState<{ conversationId: string; message: Message } | null>(null);
  const replyingTo = reply && reply.conversationId === id ? reply.message : null;
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const [selected, setSelected] = useState<Message | null>(null);
  const viewer = useImageViewer();
  const [viewerMessage, setViewerMessage] = useState<Message | null>(null);
  const [reactorsOf, setReactorsOf] = useState<Message | null>(null);
  const { failed, add: addFailed, remove: removeFailed } = useFailedDrafts(id);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [muteOpen, setMuteOpen] = useState(false);
  const muted = useIsMuted(id);
  const { data: myProfile } = useProfile();
  const myName = myProfile?.display_name ?? '';

  const typists = useTypingStore((state) => (id ? state.byConversation[id] : undefined));
  const someoneTyping = Object.keys(typists ?? {}).length > 0;

  useEffect(() => {
    if (!someoneTyping) return;
    const timer = setInterval(() => setNow(Date.now()), TYPING_TTL_MS / 4);
    return () => clearInterval(timer);
  }, [someoneTyping]);

  const { data: conversation, isError: conversationError } = useConversation(id);

  const { data: messages, isError: messagesError, refetch: refetchMessages } = useMessages(id);

  useRealtimeTable({
    channelName: `messages:${id}`,
    table: 'messages',
    event: 'INSERT',
    filter: `conversation_id=eq.${id}`,
    enabled: !!id,
    onChange: () => queryClient.invalidateQueries({ queryKey: queryKeys.messages(id) }),
  });

  useRealtimeTable({
    channelName: `messages-deleted:${id}`,
    table: 'messages',
    event: 'DELETE',
    enabled: !!id,
    onChange: (payload) => {
      const deletedId = (payload.old as { id?: string }).id;
      const cached = queryClient.getQueryData<Message[]>(queryKeys.messages(id));
      if (
        deletedId &&
        cached?.some((message) => message.id === deletedId || message.reply_to_id === deletedId)
      ) {
        queryClient.invalidateQueries({ queryKey: queryKeys.messages(id) });
      }
    },
  });

  useRealtimeTable({
    channelName: `reactions:${id}`,
    table: 'message_reactions',
    event: '*',
    enabled: !!id,
    onChange: (payload) => {
      const row = (payload.new ?? payload.old) as { message_id?: string };
      const cached = queryClient.getQueryData<Message[]>(queryKeys.messages(id));
      if (!row?.message_id || cached?.some((message) => message.id === row.message_id)) {
        queryClient.invalidateQueries({ queryKey: queryKeys.messages(id) });
      }
    },
  });

  useRealtimeTable({
    channelName: `members:${id}`,
    table: 'conversation_members',
    event: 'UPDATE',
    filter: `conversation_id=eq.${id}`,
    enabled: !!id,
    onChange: () => queryClient.invalidateQueries({ queryKey: queryKeys.conversation(id) }),
  });

  const replyTarget =
    replyingTo && (!messages || messages.some((message) => message.id === replyingTo.id))
      ? replyingTo
      : null;

  useEffect(() => {
    if (replyingTo && !replyTarget) showToast({ message: t('chat.replyGone') });
  }, [replyingTo, replyTarget]);

  useEffect(() => () => clearTimeout(highlightTimer.current), []);

  const lastMessageId = messages?.[messages.length - 1]?.id;

  const isFocused = useIsFocused();

  useEffect(() => {
    if (!isFocused || !id || !userId || !lastMessageId) return;
    markConversationRead(id)
      .then(() => queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) }))
      .catch(() => undefined);
  }, [isFocused, id, userId, lastMessageId, queryClient]);

  async function handleCopy(message: Message) {
    await Clipboard.setStringAsync(message.body);
    showToast({ tone: 'success', message: t('chat.copied') });
  }

  async function handleUnsend(message: Message) {
    const ok = await confirmDestructive({
      title: t('chat.unsendTitle'),
      message: t('chat.unsendMessage'),
      confirmLabel: t('chat.unsend'),
      icon: 'arrow-u-up-left',
    });
    if (!ok) return;
    try {
      await unsendMessage(message.id, message.image_path);
      queryClient.invalidateQueries({ queryKey: queryKeys.messages(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
      queryClient.invalidateQueries({ queryKey: queryKeys.conversation(id) });
    }
  }

  function handleChangeText(text: string) {
    setBody(text);
    if (id && userId && text.trim()) sendTyping(id, userId, myName);
  }

  function setMyReaction(messageId: string, emoji: string | null) {
    if (!userId) return;
    queryClient.setQueryData<Message[]>(queryKeys.messages(id), (current) =>
      current?.map((message) =>
        message.id === messageId
          ? {
              ...message,
              reactions: [
                ...(message.reactions ?? []).filter((reaction) => reaction.user_id !== userId),
                ...(emoji ? [{ user_id: userId, emoji }] : []),
              ],
            }
          : message,
      ),
    );
  }

  async function handleReact(message: Message, emoji: string) {
    setSelected(null);
    const removing = message.reactions?.some(
      (reaction) => reaction.user_id === userId && reaction.emoji === emoji,
    );
    setMyReaction(message.id, removing ? null : emoji);
    try {
      await toggleReaction(message.id, emoji);
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
      return;
    } finally {
      queryClient.invalidateQueries({ queryKey: queryKeys.messages(id) });
    }
    if (!removing) return;
    showUndoToast({
      message: `${emoji} borttagen.`,
      onUndo: async () => {
        try {
          await toggleReaction(message.id, emoji);
          queryClient.invalidateQueries({ queryKey: queryKeys.messages(id) });
        } catch (error) {
          showToast({ tone: 'error', message: getErrorMessage(error) });
        }
      },
    });
  }

  function startReply(message: Message) {
    if (!canReplyTo(message)) return;
    if (id) setReply({ conversationId: id, message });
    inputRef.current?.focus();
  }

  function finishJump(originalId: string) {
    setHighlightId(originalId);
    clearTimeout(highlightTimer.current);
    highlightTimer.current = setTimeout(() => {
      setHighlightId(null);
      jumpingRef.current = false;
    }, HIGHLIGHT_MS);
  }

  function handleQuotePress(originalId: string, loaded: boolean) {
    const index = list.findIndex((message) => message.id === originalId);
    if (!loaded || index < 0) {
      showToast({ message: t('chat.quoteFar') });
      return;
    }
    jumpingRef.current = true;
    listRef.current?.scrollToIndex({ index, animated: !reduced, viewPosition: 0.5 });
    finishJump(originalId);
  }

  function handleScrollToIndexFailed(info: { index: number; averageItemLength: number }) {
    listRef.current?.scrollToOffset({
      offset: info.averageItemLength * info.index,
      animated: false,
    });
    setTimeout(
      () =>
        listRef.current?.scrollToIndex({ index: info.index, animated: false, viewPosition: 0.5 }),
      SCROLL_RETRY_MS,
    );
  }

  function handleDoubleTap(message: Message) {
    const mine = message.reactions?.find((reaction) => reaction.user_id === userId);
    if (mine?.emoji === QUICK_REACTION) {
      return;
    }
    handleReact(message, QUICK_REACTION);
  }

  async function handlePickImage(source: ImageSource) {
    if (!id || !userId) return;
    const uri = await pickImage({ quality: 0.7, source });
    if (uri) setPreviewUri(uri);
  }

  function handleSendImage(caption: string) {
    if (!id || !userId || !previewUri) return;
    const draft = buildImageDraft({
      id: randomId(),
      conversationId: id,
      senderId: userId,
      caption,
      uri: previewUri,
      replyTo: replyTarget,
      sender: myProfile
        ? {
            id: userId,
            username: myProfile.username,
            display_name: myProfile.display_name,
            avatar_url: myProfile.avatar_url,
          }
        : null,
    });
    setPreviewUri(null);
    setReply(null);
    haptic('sent');
    deliver(draft);
  }

  async function deliver(draft: Message) {
    if (!id || !userId) return;
    const key = queryKeys.messages(id);
    await queryClient.cancelQueries({ queryKey: key });
    queryClient.setQueryData<Message[]>(key, (current) => [...(current ?? []), draft]);
    try {
      const { replyDropped } = await deliverDraft(draft, {
        upload: (uri) => uploadChatImage(id, uri),
        send: (input) => sendMessage(input),
      });
      if (replyDropped) showToast({ message: t('chat.replyDropped') });
      queryClient.setQueryData<Message[]>(key, (current) =>
        current?.map((message) =>
          message.id === draft.id ? { ...message, pending: false } : message,
        ),
      );
      queryClient.invalidateQueries({ queryKey: key });
      queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
    } catch {
      queryClient.setQueryData<Message[]>(key, (current) =>
        current?.filter((message) => message.id !== draft.id),
      );
      addFailed(draft);
    }
  }

  function handleRetry(message: Message) {
    removeFailed(message.id);
    haptic('sent');
    deliver({ ...message, failed: false, pending: true, created_at: new Date().toISOString() });
  }

  function handleDiscard(message: Message) {
    removeFailed(message.id);
  }

  async function handleSend() {
    await sendText(body.trim());
  }

  async function sendText(text: string) {
    if (!userId || !id || !text) return;
    const draft: Message = {
      id: randomId(),
      conversation_id: id,
      sender_id: userId,
      body: text,
      image_path: null,
      post_id: null,
      meetup_id: null,
      reply_to_id: replyTarget?.id ?? null,
      reply: replyTarget ? toQuote(replyTarget) : null,
      created_at: new Date().toISOString(),
      sender: myProfile
        ? {
            id: userId,
            username: myProfile.username,
            display_name: myProfile.display_name,
            avatar_url: myProfile.avatar_url,
          }
        : null,
      reactions: [],
      pending: true,
    };
    setBody('');
    setReply(null);
    haptic('sent');
    sendStoppedTyping(id, userId, myName);
    await deliver(draft);
  }

  function reportImage(message: Message) {
    viewer.close();
    setTimeout(() => openReport(messageReportTarget(message)), VIEWER_CLOSE_MS);
  }

  const selectedIsMine = !!selected && selected.sender_id === userId;
  const selectedIsRead =
    !!selected &&
    !!conversation &&
    !!userId &&
    readersOf(conversation, selected, userId).length > 0;
  const selectedActions: SheetAction[] = selected?.failed
    ? [
        {
          label: t('common.retry'),
          icon: 'arrow-clockwise',
          onPress: () => handleRetry(selected),
        },
        {
          label: t('composer.discard'),
          icon: 'trash',
          destructive: true,
          onPress: () => handleDiscard(selected),
        },
      ]
    : selected
      ? [
          ...(canReplyTo(selected)
            ? [
                {
                  label: t('chat.reply'),
                  icon: 'arrow-bend-up-left' as const,
                  onPress: () => startReply(selected),
                },
              ]
            : []),
          ...(selected.body.trim()
            ? [
                {
                  label: t('chat.copy'),
                  icon: 'copy' as const,
                  onPress: () => handleCopy(selected),
                },
              ]
            : []),
          ...(selectedIsMine
            ? [
                {
                  label: t('chat.unsend'),
                  icon: 'arrow-u-up-left' as const,
                  destructive: true,
                  disabled: selectedIsRead,
                  hint: selectedIsRead ? t('chat.alreadyRead') : t('chat.removedForAll'),
                  onPress: () => handleUnsend(selected),
                },
              ]
            : moderationItems({
                report: messageReportTarget(selected),
                blockLabel: `${t('common.block')} ${selected.sender?.display_name ?? t('postActions.thePerson')}`,
              })),
        ]
      : [];

  const title =
    conversation && userId ? conversationTitle(conversation, userId) : t('chatList.title');
  const isGroup = !!conversation?.is_group;
  const memberCount = conversation?.conversation_members.length ?? 0;
  const otherMemberId = conversation?.conversation_members.find(
    (member) => member.user_id !== userId,
  )?.user_id;
  const list = [
    ...(messages ?? []),
    ...failed.filter((draft) => !messages?.some((message) => message.id === draft.id)),
  ];
  const canSend = !!body.trim();
  const loadedIds = new Set(list.map((message) => message.id));
  const typing = typingLabel(activeTypists(typists, userId, now), isGroup);
  const myReaction = selected?.reactions?.find((reaction) => reaction.user_id === userId)?.emoji;
  const other = conversation?.conversation_members.find((member) => member.user_id !== userId);
  const muteMenuItem = muteItem(
    muted,
    () => setMuteOpen(true),
    () => id && muteConversation(queryClient, userId, id, null),
  );
  const headerItems = !conversation
    ? []
    : isGroup
      ? [
          {
            label: t('group.info'),
            icon: 'info' as const,
            onPress: () => router.push(`/group/${id}`),
          },
          muteMenuItem,
          {
            label: t('group.report'),
            icon: 'flag' as const,
            onPress: () => openReport({ type: 'conversation', id, userId: null, name: null }),
          },
          {
            label: t('words.leaveGroup'),
            icon: 'sign-out' as const,
            destructive: true,
            onPress: async () => {
              if (await confirmLeaveGroup(queryClient, userId, id, title))
                router.dismissTo('/chat');
            },
          },
        ]
      : [
          muteMenuItem,
          {
            label: t('words.clearChat'),
            icon: 'trash' as const,
            destructive: true,
            onPress: async () => {
              if (await confirmClearChat(queryClient, userId, id)) router.dismissTo('/chat');
            },
          },
          ...(otherMemberId
            ? moderationItems({
                report: { type: 'profile', id: otherMemberId, userId: otherMemberId, name: title },
                onBlocked: () => router.dismissTo('/chat'),
              })
            : []),
        ];

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScreenHeader
          title={title}
          subtitle={isGroup ? t('words.members', { n: memberCount }) : undefined}
          titleHint={isGroup ? t('chat.opensGroupInfo') : t('chat.showsProfile')}
          onTitlePress={
            isGroup || otherMemberId
              ? () =>
                  isGroup ? router.push(`/group/${id}`) : otherMemberId && openPerson(otherMemberId)
              : undefined
          }
          titleLeading={
            conversation && userId ? (
              <ConversationAvatar conversation={conversation} myUserId={userId} size={36} />
            ) : (
              <Avatar name={title} size={36} />
            )
          }
          actions={
            headerItems.length > 0 && !conversationError ? (
              <DropdownButton accessibilityLabel={t('common.more')} items={headerItems} />
            ) : null
          }
        />
        {conversationError ? (
          <View style={styles.goneNotice}>
            <ThemedText themeColor="textSecondary" style={styles.center}>
              {t('chat.notMember')}
            </ThemedText>
            <Button
              label={t('chat.toChats')}
              variant="secondary"
              size="sm"
              onPress={() => router.dismissTo('/chat')}
            />
          </View>
        ) : null}
        <KeyboardAvoider style={styles.container}>
          <GestureHandlerRootView style={styles.container}>
            <FlatList
              ref={listRef}
              data={list}
              keyExtractor={(item) => item.id}
              renderItem={({ item, index }) => (
                <MessageBubble
                  message={item}
                  previous={list[index - 1]}
                  next={list[index + 1]}
                  isMine={item.sender_id === userId}
                  showNames={isGroup}
                  myUserId={userId}
                  loadedIds={loadedIds}
                  highlighted={item.id === highlightId}
                  onReply={startReply}
                  onQuotePress={handleQuotePress}
                  onLongPress={(message) => {
                    if (message.pending) return;
                    setSelected(message);
                  }}
                  onOpenImage={(url, from) => {
                    setViewerMessage(item);
                    viewer.show(
                      [
                        {
                          id: item.id,
                          url,
                          cacheKey: item.image_path,
                          label: t('chat.photoInChat'),
                        },
                      ],
                      0,
                      from,
                      Radius.xl,
                    );
                  }}
                  onDoubleTap={handleDoubleTap}
                  onToggleReaction={handleReact}
                  onShowReactors={(message) => {
                    setReactorsOf(message);
                  }}
                  onRetry={handleRetry}
                />
              )}
              ListFooterComponent={
                <>
                  {conversation && userId && list.length > 0 ? (
                    <ReadReceipt
                      conversation={conversation}
                      message={list[list.length - 1]}
                      myUserId={userId}
                    />
                  ) : null}
                  {typing ? <TypingBubble label={typing} /> : null}
                </>
              }
              contentContainerStyle={styles.list}
              onContentSizeChange={() => {
                if (!jumpingRef.current) listRef.current?.scrollToEnd({ animated: true });
              }}
              onScrollToIndexFailed={handleScrollToIndexFailed}
              ListEmptyComponent={
                messagesError && !messages ? (
                  <ErrorState message={loadError('messages')} onRetry={refetchMessages} />
                ) : !messages ? (
                  <View
                    style={styles.loadingThread}
                    accessibilityLabel={t('chat.loadingMessages')}
                    accessibilityRole="progressbar"
                  >
                    {LOADING_BUBBLES.map((bubble, index) => (
                      <Skeleton
                        key={index}
                        width={bubble.width}
                        height={36}
                        radius={Radius.lg}
                        style={{ alignSelf: bubble.mine ? 'flex-end' : 'flex-start' }}
                      />
                    ))}
                  </View>
                ) : messages && !isGroup && other ? (
                  <View style={styles.emptyThread}>
                    <Avatar
                      name={title}
                      avatarPath={other.profiles?.avatar_url ?? null}
                      size={72}
                    />
                    <View style={styles.emptyName}>
                      <ThemedText type="headline">{title}</ThemedText>
                      {other.profiles ? (
                        <ThemedText type="small" themeColor="textSecondary">
                          @{other.profiles.username}
                        </ThemedText>
                      ) : null}
                    </View>
                    <Chip
                      label={t('chatList.sayHi')}
                      selected={false}
                      leading={<ThemedText style={Typography.emoji}>{t('chat.wave')}</ThemedText>}
                      onPress={() => sendText(t('chat.wave'))}
                    />
                  </View>
                ) : messages ? (
                  <View style={styles.emptyThread}>
                    {conversation && userId ? (
                      <ConversationAvatar conversation={conversation} myUserId={userId} size={72} />
                    ) : null}
                    <ThemedText type="headline">{title}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {t('chat.noMessages')}
                    </ThemedText>
                  </View>
                ) : undefined
              }
            />
            <Composer
              ref={inputRef}
              above={
                replyTarget ? (
                  <ReplyBar
                    message={replyTarget}
                    myUserId={userId}
                    onClose={() => setReply(null)}
                  />
                ) : null
              }
              value={body}
              onChangeText={handleChangeText}
              onSend={handleSend}
              placeholder={t('chat.placeholder')}
              inputLabel={t('chat.message')}
              sendLabel={t('words.send')}
              maxLength={MAX_MESSAGE_LENGTH}
              sendDisabled={!canSend}
              leading={
                <>
                  <IconButton
                    icon={PhotoSource.camera.icon}
                    size={44}
                    accessibilityLabel={PhotoSource.camera.label}
                    onPress={() => handlePickImage('camera')}
                  />
                  <IconButton
                    icon={PhotoSource.library.icon}
                    size={44}
                    accessibilityLabel={t('chat.sendPhoto')}
                    onPress={() => handlePickImage('library')}
                  />
                </>
              }
            />
          </GestureHandlerRootView>
        </KeyboardAvoider>
        <ActionSheet
          visible={!!selected}
          title={selected ? selected.body.slice(0, 80) || t('chat.photo') : undefined}
          onClose={() => setSelected(null)}
          actions={selectedActions}
          header={
            selected && !selected.failed ? (
              <EmojiPicker
                chosen={myReaction ? [myReaction] : []}
                onPick={(emoji) => handleReact(selected, emoji)}
              />
            ) : null
          }
        />
        <MuteSheet
          conversationId={muteOpen ? (id ?? null) : null}
          onClose={() => setMuteOpen(false)}
        />
        <ReactorsSheet
          reactors={reactorsOf ? reactorsOfMessage(reactorsOf, conversation, userId) : null}
          onClose={() => setReactorsOf(null)}
        />
        <ImagePreview
          key={previewUri ?? 'none'}
          uri={previewUri}
          onCancel={() => setPreviewUri(null)}
          onSend={handleSendImage}
        />
        <ImageViewer
          state={viewer.state}
          onClose={viewer.close}
          actions={() =>
            viewerMessage && viewerMessage.sender_id !== userId ? (
              <DropdownButton
                accessibilityLabel={t('spotPhotos.more')}
                items={moderationItems({
                  report: messageReportTarget(viewerMessage),
                  blockLabel: `${t('common.block')} ${viewerMessage.sender?.display_name ?? t('postActions.thePerson')}`,
                  onReport: () => reportImage(viewerMessage),
                  onBlocked: viewer.close,
                })}
              />
            ) : null
          }
        />
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  goneNotice: { alignItems: 'center', gap: Spacing.two, padding: Spacing.three },
  list: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    gap: Spacing.half,
    flexGrow: 1,
  },
  center: { textAlign: 'center' },
  loadingThread: { gap: Spacing.two, paddingTop: Spacing.two },
  emptyThread: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  emptyName: { alignItems: 'center', gap: Spacing.half },
});
