import { t } from '@/i18n';
import type { Reactor } from '@/components/reactors-sheet';
import type { Message } from '@/features/chat/api';
import type { Conversation } from '@/lib/chat-state';

export function reactorsOfMessage(
  message: Message,
  conversation: Conversation | undefined,
  myUserId: string | undefined,
): Reactor[] {
  const people = new Map(
    (conversation?.conversation_members ?? []).map((member) => [member.user_id, member.profiles]),
  );
  return message.reactions.map((reaction) => {
    const person = people.get(reaction.user_id);
    return {
      userId: reaction.user_id,
      name:
        reaction.user_id === myUserId
          ? t('words.you')
          : (person?.display_name ?? t('words.unknownUser')),
      avatarPath: person?.avatar_url,
      emoji: reaction.emoji,
    };
  });
}
