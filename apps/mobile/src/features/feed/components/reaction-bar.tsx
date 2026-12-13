import { useState } from 'react';
import { Icon } from '@/components/icon';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { ActionSheet } from '@/components/action-sheet';
import { Avatar } from '@/components/avatar';
import { EmojiPicker } from '@/components/emoji-picker';
import { ThemedText } from '@/components/themed-text';
import { Pressed, Radius, Spacing } from '@/constants/theme';
import { REACTIONS } from '@/constants/reactions';
import { usePostReaction } from '@/features/feed/hooks';
import { useTheme } from '@/hooks/use-theme';
import { useUserId } from '@/hooks/use-user-id';
import { commentCount, type Post } from '@/features/feed/api';

function whoReacted(post: Post) {
  const byPerson = new Map<string, { name: string; avatarPath: string | null; emojis: string[] }>();
  post.reactions.forEach((reaction) => {
    const entry = byPerson.get(reaction.user_id) ?? {
      name: reaction.profile?.display_name ?? t('reactions.unknown'),
      avatarPath: reaction.profile?.avatar_url ?? null,
      emojis: [],
    };
    entry.emojis.push(reaction.emoji);
    byPerson.set(reaction.user_id, entry);
  });
  return [...byPerson.entries()];
}

export function ReactionBar({ post, onComment }: { post: Post; onComment?: () => void }) {
  const theme = useTheme();
  const userId = useUserId();
  const react = usePostReaction();
  const [listOpen, setListOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const myEmojis = post.reactions.filter((r) => r.user_id === userId).map((r) => r.emoji);
  const people = whoReacted(post);
  const comments = commentCount(post);

  return (
    <View style={styles.row}>
      {REACTIONS.map((emoji) => {
        const count = post.reactions.filter((r) => r.emoji === emoji).length;
        if (count === 0) return null;
        const mine = post.reactions.some((r) => r.emoji === emoji && r.user_id === userId);
        return (
          <Pressable
            key={emoji}
            accessibilityRole="button"
            accessibilityState={{ selected: mine }}
            accessibilityLabel={
              mine ? t('reactions.removeMine', { emoji }) : t('reactions.reactWith', { emoji })
            }
            onPress={() => react(post, emoji)}
            hitSlop={8}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: mine ? theme.backgroundSelected : theme.backgroundElement,
                borderColor: mine ? theme.brand : 'transparent',
              },
              pressed && Pressed.content,
            ]}
          >
            <ThemedText type="small">{emoji}</ThemedText>
            <ThemedText type="smallBold" themeColor={mine ? 'text' : 'textSecondary'}>
              {count}
            </ThemedText>
          </Pressable>
        );
      })}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('reactions.react')}
        onPress={() => setPickerOpen(true)}
        hitSlop={8}
        style={({ pressed }) => [
          styles.chip,
          { backgroundColor: theme.backgroundElement, borderColor: 'transparent' },
          pressed && Pressed.content,
        ]}
      >
        <Icon name="smiley" size={20} color={theme.textSecondary} />
      </Pressable>
      {onComment ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            comments > 0 ? t('comments.button', { count: comments }) : t('comments.buttonNone')
          }
          onPress={onComment}
          hitSlop={8}
          style={({ pressed }) => [
            styles.chip,
            { backgroundColor: theme.backgroundElement, borderColor: 'transparent' },
            pressed && Pressed.content,
          ]}
        >
          <Icon name="chat-circle" size={20} color={theme.textSecondary} />
          {comments > 0 ? (
            <ThemedText type="smallBold" themeColor="textSecondary">
              {comments}
            </ThemedText>
          ) : null}
        </Pressable>
      ) : null}
      {people.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('reactions.showWho')}
          onPress={() => setListOpen(true)}
          hitSlop={14}
          style={({ pressed }) => [styles.who, pressed && Pressed.content]}
        >
          <View style={styles.faces}>
            {people.slice(0, 3).map(([id, person], index) => (
              <View key={id} style={index > 0 && styles.overlap}>
                <Avatar name={person.name} avatarPath={person.avatarPath} size={20} />
              </View>
            ))}
          </View>
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
            {people.length === 1
              ? people[0][1].name.split(' ')[0]
              : t('reactions.people', {
                  name: people[0][1].name.split(' ')[0],
                  count: people.length - 1,
                })}
          </ThemedText>
        </Pressable>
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
      <ActionSheet
        visible={listOpen}
        title={t('reactions.title')}
        onClose={() => setListOpen(false)}
        actions={[]}
        header={
          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {people.map(([id, person]) => (
              <View key={id} style={styles.person}>
                <Avatar name={person.name} avatarPath={person.avatarPath} size={36} />
                <ThemedText type="headline" numberOfLines={1} style={styles.personName}>
                  {person.name}
                </ThemedText>
                <ThemedText>{person.emojis.join(' ')}</ThemedText>
              </View>
            ))}
          </ScrollView>
        }
      />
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
  overlap: { marginLeft: -6 },
  list: { maxHeight: 360 },
  listContent: { gap: Spacing.two, paddingBottom: Spacing.two },
  person: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 48 },
  personName: { flex: 1 },
});
