import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ActionSheet, type SheetAction } from '@/components/action-sheet';
import { Avatar } from '@/components/avatar';
import { IconButton } from '@/components/icon-button';
import { ThemedText } from '@/components/themed-text';
import { Pressed, Spacing } from '@/constants/theme';
import { type Post, type PostComment } from '@/features/feed/api';
import { useDeleteComment } from '@/features/feed/hooks';
import {
  commentReportTarget,
  useModerationItems,
} from '@/features/moderation/use-moderation-items';
import { useUserId } from '@/hooks/use-user-id';
import { t } from '@/i18n';
import { formatPostAge } from '@/lib/time';
import { openPerson } from '@/store/person-sheet';

export function CommentList({
  post,
  comments,
  onReply,
}: {
  post: Post;
  comments: PostComment[];
  onReply: (name: string) => void;
}) {
  const userId = useUserId();
  const moderationItems = useModerationItems();
  const removeComment = useDeleteComment(post.id);
  const [selected, setSelected] = useState<PostComment | null>(null);

  function actionsFor(comment: PostComment): SheetAction[] {
    const mine = comment.author_id === userId;
    const name = comment.author?.display_name ?? t('words.unknownUser');
    const remove: SheetAction[] =
      mine || post.author_id === userId
        ? [
            {
              label: t('comments.remove'),
              icon: 'trash',
              destructive: true,
              onPress: () => removeComment(comment),
            },
          ]
        : [];
    if (mine) return remove;
    return [
      ...moderationItems({
        report: commentReportTarget(comment),
        reportLabel: t('comments.report'),
        blockLabel: `${t('common.block')} ${name}`,
      }),
      ...remove,
    ];
  }

  return (
    <View style={styles.list}>
      {comments.map((comment) => {
        const name = comment.author?.display_name ?? t('words.unknownUser');
        return (
          <Pressable
            key={comment.id}
            accessible={false}
            onLongPress={() => setSelected(comment)}
            style={styles.row}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('postItem.showPerson', { name })}
              disabled={!comment.author}
              onPress={() => comment.author && openPerson(comment.author.id)}
              hitSlop={4}
              style={({ pressed }) => pressed && Pressed.content}
            >
              <Avatar name={name} avatarPath={comment.author?.avatar_url} size={32} />
            </Pressable>
            <View style={styles.text}>
              <View style={styles.meta}>
                <ThemedText type="smallBold" numberOfLines={1} style={styles.name}>
                  {name}
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {formatPostAge(comment.created_at)}
                </ThemedText>
              </View>
              <ThemedText type="small">{comment.body}</ThemedText>
              {comment.author_id !== userId ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('comments.replyTo', { name })}
                  onPress={() => onReply(name.split(' ')[0])}
                  hitSlop={{ top: 12, bottom: 12, left: 8, right: 16 }}
                  style={({ pressed }) => [styles.reply, pressed && Pressed.content]}
                >
                  <ThemedText type="caption" themeColor="textSecondary">
                    {t('comments.reply')}
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
            <IconButton
              icon="dots-three"
              variant="plain"
              size={32}
              accessibilityLabel={t('comments.more')}
              onPress={() => setSelected(comment)}
            />
          </Pressable>
        );
      })}
      <ActionSheet
        visible={!!selected}
        onClose={() => setSelected(null)}
        actions={selected ? actionsFor(selected) : []}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  text: { flex: 1, gap: Spacing.half },
  meta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  name: { flexShrink: 1 },
  reply: { alignSelf: 'flex-start', minHeight: 24, justifyContent: 'center' },
});
