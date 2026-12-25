import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ActionSheet, type SheetAction } from '@/components/action-sheet';
import { Avatar } from '@/components/avatar';
import { IconButton } from '@/components/icon-button';
import { LinkifiedText } from '@/components/linkified-text';
import { Tappable } from '@/components/tappable';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { type Post, type PostComment } from '@/features/feed/api';
import { type PendingComment, useDeleteComment } from '@/features/feed/hooks';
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
  onRetry,
}: {
  post: Post;
  comments: (PostComment | PendingComment)[];
  onReply: (name: string) => void;
  onRetry: (comment: PendingComment) => void;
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
              label: t('common.remove'),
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
        if ('sendState' in comment) {
          return (
            <View
              key={comment.id}
              style={[styles.row, comment.sendState === 'sending' && styles.unsent]}
            >
              <Avatar name={name} avatarPath={comment.author?.avatar_url} size={32} />
              <View style={styles.text}>
                <View style={styles.meta}>
                  <ThemedText type="smallBold" numberOfLines={1} style={styles.name}>
                    {name}
                  </ThemedText>
                  {comment.sendState === 'sending' ? (
                    <ThemedText type="caption" themeColor="textSecondary">
                      {t('comments.sending')}
                    </ThemedText>
                  ) : null}
                </View>
                <LinkifiedText type="small" text={comment.body} />
                {comment.sendState === 'failed' ? (
                  <Tappable
                    accessibilityLabel={t('common.retry')}
                    onPress={() => onRetry(comment)}
                    hitSlop={{ top: 12, bottom: 12, left: 8, right: 16 }}
                    style={styles.reply}
                  >
                    <ThemedText type="caption" themeColor="danger">
                      {t('common.retry')}
                    </ThemedText>
                  </Tappable>
                ) : null}
              </View>
            </View>
          );
        }
        return (
          <Tappable
            key={comment.id}
            accessible={false}
            accessibilityLabel={undefined}
            onLongPress={() => setSelected(comment)}
            style={styles.row}
          >
            <Tappable
              accessibilityLabel={t('detail.showPerson', { name })}
              disabled={!comment.author}
              onPress={() => comment.author && openPerson(comment.author.id)}
              hitSlop={4}
            >
              <Avatar name={name} avatarPath={comment.author?.avatar_url} size={32} />
            </Tappable>
            <View style={styles.text}>
              <View style={styles.meta}>
                <ThemedText type="smallBold" numberOfLines={1} style={styles.name}>
                  {name}
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {formatPostAge(comment.created_at)}
                </ThemedText>
              </View>
              <LinkifiedText
                type="small"
                text={comment.body}
                onLongPress={() => setSelected(comment)}
              />
              {comment.author_id !== userId ? (
                <Tappable
                  accessibilityLabel={t('comments.replyTo', { name })}
                  onPress={() => onReply(name.split(' ')[0])}
                  hitSlop={{ top: 12, bottom: 12, left: 8, right: 16 }}
                  style={styles.reply}
                >
                  <ThemedText type="caption" themeColor="textSecondary">
                    {t('comments.reply')}
                  </ThemedText>
                </Tappable>
              ) : null}
            </View>
            <IconButton
              icon="dots-three"
              variant="plain"
              size={32}
              accessibilityLabel={t('comments.more')}
              onPress={() => setSelected(comment)}
            />
          </Tappable>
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
  unsent: { opacity: 0.6 },
  reply: { alignSelf: 'flex-start', minHeight: 24, justifyContent: 'center' },
});
