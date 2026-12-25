import { useState, type RefObject } from 'react';
import { StyleSheet, View, type HostInstance } from 'react-native';
import { Photo } from '@/components/photo';
import { Avatar } from '@/components/avatar';
import { Tappable } from '@/components/tappable';
import { ChatImage, chatImageStyle } from '@/features/chat/components/chat-image';
import { MeetupCard } from '@/features/chat/components/meetup-card';
import { LinkifiedText } from '@/components/linkified-text';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { QUICK_REACTION } from '@/constants/reactions';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { type Message } from '@/features/chat/api';
import { linksIn } from '@/lib/links';
import { clockText, formatDayDivider, MINUTE_MS } from '@/lib/time';
import { ReactionChips } from '@/features/chat/components/reaction-chips';
import { useTaps } from '@/features/chat/components/use-taps';
import { ReplyQuote } from '@/features/chat/components/reply-quote';
import { SwipeToReply } from '@/features/chat/components/swipe-to-reply';
import { canReplyTo, quoteState, replyAccessibility } from '@/features/chat/reply';
import { SharedPostCard } from '@/features/feed/components/shared-post-card';

const GROUP_WINDOW_MS = 5 * MINUTE_MS;

const DIVIDER_GAP_MS = 30 * MINUTE_MS;

const AVATAR_SIZE = 28;

const TIGHT = 6;

const ROUND = Radius.xl;

function gapMs(a: Message, b: Message) {
  return Math.abs(new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

function continues(a: Message | undefined, b: Message | undefined) {
  return !!a && !!b && a.sender_id === b.sender_id && gapMs(a, b) < GROUP_WINDOW_MS;
}

export function TypingBubble({ label }: { label: string }) {
  const theme = useTheme();
  return (
    <View style={styles.typingRow} accessibilityLiveRegion="polite" accessibilityLabel={label}>
      <View style={[styles.typingBubble, { backgroundColor: theme.backgroundElement }]}>
        {[0.45, 0.7, 1].map((opacity) => (
          <View
            key={opacity}
            style={[styles.typingDot, { backgroundColor: theme.textSecondary, opacity }]}
          />
        ))}
      </View>
      <ThemedText type="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

type BubbleProps = {
  message: Message;
  previous?: Message;
  next?: Message;
  isMine: boolean;
  showNames: boolean;
  myUserId: string | undefined;
  loadedIds: ReadonlySet<string>;
  highlighted?: boolean;
  onReply: (message: Message) => void;
  onQuotePress: (originalId: string, loaded: boolean) => void;
  onLongPress: (message: Message) => void;
  onOpenImage: (url: string, from: RefObject<HostInstance | null>) => void;
  onDoubleTap: (message: Message) => void;
  onToggleReaction: (message: Message, emoji: string) => void;
  onShowReactors: (message: Message) => void;
  onRetry: (message: Message) => void;
};

export function MessageBubble({
  message,
  previous,
  next,
  isMine,
  showNames,
  myUserId,
  loadedIds,
  highlighted = false,
  onReply,
  onQuotePress,
  onLongPress,
  onOpenImage,
  onDoubleTap,
  onToggleReaction,
  onShowReactors,
  onRetry,
}: BubbleProps) {
  const theme = useTheme();
  const [showTime, setShowTime] = useState(false);
  const interactive = !message.pending && !message.failed;
  const replyable = canReplyTo(message);
  const quote = quoteState(message, loadedIds);
  const onReplyAction = replyable ? () => onReply(message) : undefined;
  const handleTap = useTaps(
    () => setShowTime((current) => !current),
    () => onDoubleTap(message),
  );
  const showDivider = !previous || gapMs(previous, message) >= DIVIDER_GAP_MS;
  const joinsPrevious = !showDivider && continues(previous, message);
  const joinsNext = continues(message, next) && gapMs(message, next!) < DIVIDER_GAP_MS;
  const senderName = message.sender?.display_name ?? t('words.unknownUser');

  const corners = isMine
    ? {
        borderTopRightRadius: joinsPrevious ? TIGHT : ROUND,
        borderBottomRightRadius: joinsNext ? TIGHT : ROUND,
      }
    : {
        borderTopLeftRadius: joinsPrevious ? TIGHT : ROUND,
        borderBottomLeftRadius: joinsNext ? TIGHT : ROUND,
      };

  return (
    <View style={!joinsPrevious && styles.groupStart}>
      {showDivider ? (
        <ThemedText type="caption" themeColor="textSecondary" style={styles.divider}>
          {formatDayDivider(message.created_at)}
        </ThemedText>
      ) : null}
      {!isMine && showNames && !joinsPrevious ? (
        <ThemedText type="caption" themeColor="textSecondary" style={styles.senderName}>
          {senderName}
        </ThemedText>
      ) : null}
      <SwipeToReply enabled={replyable} onReply={() => onReply(message)}>
        <View
          collapsable={false}
          style={[
            styles.bubbleRow,
            isMine && styles.bubbleRowMine,
            highlighted && { backgroundColor: theme.backgroundSelected },
          ]}
        >
          {!isMine ? (
            joinsNext ? (
              <View style={styles.avatarSpacer} />
            ) : (
              <Avatar
                name={senderName}
                avatarPath={message.sender?.avatar_url}
                size={AVATAR_SIZE}
              />
            )
          ) : null}
          <View
            style={[
              styles.bubbleColumn,
              isMine && styles.bubbleColumnMine,
              message.pending && styles.pending,
            ]}
          >
            <ReplyQuote state={quote} myUserId={myUserId} onPress={onQuotePress} />
            {message.post_id ? (
              <SharedPostCard
                postId={message.post_id}
                onLongPress={() => onLongPress(message)}
                onReply={onReplyAction}
              />
            ) : null}
            {message.localImageUri && !message.image_path ? (
              <View>
                <Photo
                  url={message.localImageUri}
                  style={[chatImageStyle, corners]}
                  accessibilityLabel={
                    message.failed
                      ? t('messageBubble.photoFailed')
                      : t('messageBubble.photoSending')
                  }
                />
                {message.pending ? (
                  <ThemedText type="caption" themeColor="textSecondary" style={styles.time}>
                    {t('messageBubble.sending')}
                  </ThemedText>
                ) : null}
              </View>
            ) : null}
            {message.image_path ? (
              <ChatImage
                path={message.image_path}
                corners={corners}
                onOpen={onOpenImage}
                onDoubleTap={interactive ? () => onDoubleTap(message) : undefined}
                onLongPress={() => onLongPress(message)}
                onReply={onReplyAction}
              />
            ) : null}
            {message.meetup_id ? (
              <MeetupCard
                meetupId={message.meetup_id}
                onLongPress={() => onLongPress(message)}
                onReply={onReplyAction}
              />
            ) : null}
            {message.body.trim() && !message.meetup_id ? (
              <Tappable
                accessibilityLabel={undefined}
                {...replyAccessibility(onReplyAction, linksIn(message.body))}
                onPress={
                  message.failed ? () => onRetry(message) : interactive ? handleTap : undefined
                }
                onLongPress={() => onLongPress(message)}
                accessibilityHint={
                  message.failed
                    ? t('messageBubble.tapRetry')
                    : t('messageBubble.hint', { emoji: QUICK_REACTION })
                }
                style={[
                  styles.bubble,
                  corners,
                  { backgroundColor: isMine ? theme.brand : theme.backgroundElement },
                  message.failed && styles.pending,
                ]}
              >
                <LinkifiedText
                  text={message.body}
                  linkColor={isMine ? 'brandText' : 'info'}
                  onLongPress={() => onLongPress(message)}
                  style={isMine ? { color: theme.brandText } : undefined}
                />
              </Tappable>
            ) : null}
            <ReactionChips
              reactions={message.reactions ?? []}
              myUserId={myUserId}
              isMine={isMine}
              onToggle={interactive ? (emoji) => onToggleReaction(message, emoji) : undefined}
              onShowWho={() => onShowReactors(message)}
            />
            {message.failed ? (
              <Tappable
                accessibilityLabel={t('messageBubble.failed')}
                onPress={() => onRetry(message)}
                hitSlop={16}
              >
                <ThemedText type="caption" style={{ color: theme.danger }}>
                  {t('messageBubble.failed')}
                </ThemedText>
              </Tappable>
            ) : showTime ? (
              <ThemedText type="caption" themeColor="textSecondary" style={styles.time}>
                {clockText(new Date(message.created_at))}
              </ThemedText>
            ) : null}
          </View>
        </View>
      </SwipeToReply>
    </View>
  );
}

const styles = StyleSheet.create({
  groupStart: { marginTop: Spacing.two },
  bubbleColumn: { maxWidth: '78%', gap: Spacing.half, alignItems: 'flex-start' },
  bubbleColumnMine: { alignItems: 'flex-end' },
  time: { paddingHorizontal: Spacing.two },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.two,
  },
  typingBubble: {
    flexDirection: 'row',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.twoHalf,
    borderRadius: ROUND,
  },
  typingDot: { width: 7, height: 7, borderRadius: Radius.pill },
  divider: { alignSelf: 'center', paddingVertical: Spacing.two },
  senderName: { marginLeft: AVATAR_SIZE + Spacing.three, marginBottom: Spacing.half },
  bubbleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
    borderRadius: Radius.lg,
  },
  bubbleRowMine: { justifyContent: 'flex-end' },
  pending: { opacity: 0.6 },
  avatarSpacer: { width: AVATAR_SIZE },
  bubble: {
    maxWidth: '100%',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: ROUND,
  },
});
