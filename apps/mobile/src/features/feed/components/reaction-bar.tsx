import { useState } from 'react';
import { Icon } from '@/components/icon';
import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { ActionSheet } from '@/components/action-sheet';
import { ReactorsSheet } from '@/components/reactors-sheet';
import { Avatar } from '@/components/avatar';
import { EmojiPicker } from '@/components/emoji-picker';
import { Tappable } from '@/components/tappable';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { REACTIONS } from '@/constants/reactions';
import { usePostReaction } from '@/features/feed/hooks';
import { useTheme } from '@/hooks/use-theme';
import { useUserId } from '@/hooks/use-user-id';
import { groupReactors } from '@/features/feed/reactors';
import { commentCount, type Post } from '@/features/feed/api';

export function ReactionBar({ post, onComment }: { post: Post; onComment?: () => void }) {
  const theme = useTheme();
  const userId = useUserId();
  const react = usePostReaction();
  const [listOpen, setListOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const myEmojis = post.reactions.filter((r) => r.user_id === userId).map((r) => r.emoji);
  const people = groupReactors(post.reactions, userId);
  const comments = commentCount(post);

  return (
    <View style={styles.row}>
      {REACTIONS.map((emoji) => {
        const count = post.reactions.filter((r) => r.emoji === emoji).length;
        if (count === 0) return null;
        const mine = post.reactions.some((r) => r.emoji === emoji && r.user_id === userId);
        return (
          <Tappable
            key={emoji}
            accessibilityState={{ selected: mine }}
            accessibilityLabel={
              mine ? t('reactions.removeMine', { emoji }) : t('reactions.reactWith', { emoji })
            }
            onPress={() => react(post, emoji)}
            hitSlop={8}
            style={[
              styles.chip,
              {
                backgroundColor: mine ? theme.backgroundSelected : theme.backgroundElement,
                borderColor: mine ? theme.brandOnSurface : 'transparent',
              },
            ]}
          >
            <ThemedText type="small">{emoji}</ThemedText>
            <ThemedText type="smallBold" themeColor={mine ? 'text' : 'textSecondary'}>
              {count}
            </ThemedText>
          </Tappable>
        );
      })}
      <Tappable
        accessibilityLabel={t('reactions.react')}
        onPress={() => setPickerOpen(true)}
        hitSlop={8}
        style={[
          styles.chip,
          { backgroundColor: theme.backgroundElement, borderColor: 'transparent' },
        ]}
      >
        <Icon name="smiley" size={20} color={theme.textSecondary} />
      </Tappable>
      {onComment ? (
        <Tappable
          accessibilityLabel={
            comments > 0 ? t('comments.button', { count: comments }) : t('comments.buttonNone')
          }
          onPress={onComment}
          hitSlop={8}
          style={[
            styles.chip,
            { backgroundColor: theme.backgroundElement, borderColor: 'transparent' },
          ]}
        >
          <Icon name="chat-circle" size={20} color={theme.textSecondary} />
          {comments > 0 ? (
            <ThemedText type="smallBold" themeColor="textSecondary">
              {comments}
            </ThemedText>
          ) : null}
        </Tappable>
      ) : null}
      {people.length > 0 ? (
        <Tappable
          accessibilityLabel={t('reactions.showWho')}
          onPress={() => setListOpen(true)}
          hitSlop={14}
          style={styles.who}
        >
          <View style={styles.faces}>
            {people.slice(0, 3).map((person, index) => (
              <View key={person.userId} style={index > 0 && styles.overlap}>
                <Avatar name={person.name} avatarPath={person.avatarPath} size={20} />
              </View>
            ))}
          </View>
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
            {people.length === 1
              ? people[0].name.split(' ')[0]
              : t('reactions.people', {
                  name: people[0].name.split(' ')[0],
                  count: people.length - 1,
                })}
          </ThemedText>
        </Tappable>
      ) : null}
      <ActionSheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        actions={[]}
        header={
          <EmojiPicker
            chosen={myEmojis}
            onPick={(emoji) => {
              setPickerOpen(false);
              react(post, emoji);
            }}
          />
        }
      />
      <ReactorsSheet reactors={listOpen ? people : null} onClose={() => setListOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minHeight: 32,
    paddingHorizontal: Spacing.twoHalf,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
  },
  who: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.one,
  },
  faces: { flexDirection: 'row' },
  overlap: { marginLeft: -Spacing.one },
});
