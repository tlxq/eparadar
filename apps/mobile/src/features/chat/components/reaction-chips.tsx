import { StyleSheet, View } from 'react-native';
import { Tappable } from '@/components/tappable';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { type Message } from '@/features/chat/api';

function groupReactions(reactions: Message['reactions'], myUserId: string | undefined) {
  const groups: { emoji: string; count: number; mine: boolean }[] = [];
  for (const reaction of reactions) {
    let group = groups.find((item) => item.emoji === reaction.emoji);
    if (!group) {
      group = { emoji: reaction.emoji, count: 0, mine: false };
      groups.push(group);
    }
    group.count += 1;
    if (reaction.user_id === myUserId) group.mine = true;
  }
  return groups;
}

export function ReactionChips({
  reactions,
  myUserId,
  isMine,
  onToggle,
  onShowWho,
}: {
  reactions: Message['reactions'];
  myUserId: string | undefined;
  isMine: boolean;
  onToggle?: (emoji: string) => void;
  onShowWho?: () => void;
}) {
  const theme = useTheme();
  if (reactions.length === 0) return null;
  const groups = groupReactions(reactions, myUserId);

  return (
    <View style={[styles.reactions, isMine ? styles.reactionsMine : styles.reactionsTheirs]}>
      {groups.map((group) => (
        <Tappable
          key={group.emoji}
          accessibilityLabel={`${group.emoji} ${group.count}`}
          accessibilityState={{ selected: group.mine }}
          accessibilityHint={
            group.mine ? t('messageBubble.removeReaction') : t('messageBubble.sameReaction')
          }
          disabled={!onToggle}
          onPress={() => onToggle?.(group.emoji)}
          onLongPress={onShowWho}
          hitSlop={{ top: 14, bottom: 14, left: 4, right: 4 }}
          style={[
            styles.reactionChip,
            {
              backgroundColor: theme.backgroundSelected,
              borderColor: group.mine ? theme.brand : theme.background,
            },
          ]}
        >
          <ThemedText type="caption">{group.emoji}</ThemedText>
          {group.count > 1 ? (
            <ThemedText type="caption" themeColor="textSecondary">
              {group.count}
            </ThemedText>
          ) : null}
        </Tappable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  reactions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
    marginTop: -Spacing.two,
  },
  reactionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.half,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Radius.pill,
    borderWidth: 2,
  },
  reactionsMine: { alignSelf: 'flex-end', marginRight: Spacing.two },
  reactionsTheirs: { alignSelf: 'flex-start', marginLeft: Spacing.two },
});
