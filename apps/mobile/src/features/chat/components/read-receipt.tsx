import { StyleSheet, View } from 'react-native';
import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Spacing } from '@/constants/theme';
import { type Message } from '@/features/chat/api';
import { type Conversation, memberName } from '@/lib/chat-state';
import { readersOf } from '@/lib/chat-state';
import { clockText } from '@/lib/time';

const MAX_READER_AVATARS = 5;

export function ReadReceipt({
  conversation,
  message,
  myUserId,
}: {
  conversation: Conversation;
  message: Message;
  myUserId: string;
}) {
  const readers = readersOf(conversation, message, myUserId);
  if (readers.length === 0) return null;

  if (!conversation.is_group) {
    if (message.sender_id !== myUserId) return null;
    return (
      <ThemedText type="caption" themeColor="textSecondary" style={styles.seen}>
        {t('messageBubble.seen', { time: clockText(new Date(readers[0].last_read_at!)) })}
      </ThemedText>
    );
  }

  const extra = readers.length - MAX_READER_AVATARS;
  return (
    <View
      style={styles.readers}
      accessibilityLabel={t('messageBubble.readBy', { names: readers.map(memberName).join(', ') })}
    >
      {readers.slice(0, MAX_READER_AVATARS).map((reader) => (
        <Avatar
          key={reader.user_id}
          name={memberName(reader)}
          avatarPath={reader.profiles?.avatar_url ?? null}
          size={16}
        />
      ))}
      {extra > 0 ? (
        <ThemedText type="caption" themeColor="textSecondary">
          +{extra}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  seen: { alignSelf: 'flex-end', paddingTop: Spacing.one },
  readers: {
    flexDirection: 'row',
    alignSelf: 'flex-end',
    alignItems: 'center',
    gap: Spacing.half,
    paddingTop: Spacing.one,
  },
});
