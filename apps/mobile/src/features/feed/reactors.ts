import { t } from '@/i18n';
import type { Reactor } from '@/components/reactors-sheet';
import type { PostReaction } from '@/features/feed/api';

export function groupReactors(reactions: PostReaction[], myUserId: string | undefined): Reactor[] {
  const byPerson = new Map<string, Reactor>();
  reactions.forEach((reaction) => {
    const entry = byPerson.get(reaction.user_id);
    if (entry) {
      entry.emoji = `${entry.emoji} ${reaction.emoji}`;
      return;
    }
    byPerson.set(reaction.user_id, {
      userId: reaction.user_id,
      name:
        reaction.user_id === myUserId
          ? t('words.you')
          : (reaction.profile?.display_name ?? t('words.unknownUser')),
      avatarPath: reaction.profile?.avatar_url ?? null,
      emoji: reaction.emoji,
    });
  });
  return [...byPerson.values()];
}
