import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { ActionSheet, type SheetAction } from '@/components/action-sheet';
import { t } from '@/i18n';
import { deletePost, type Post } from '@/features/feed/api';
import { confirmDestructive } from '@/lib/confirm';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { openSharePost } from '@/store/share-post';
import { showToast } from '@/store/toast';
import { useModerationItems } from '@/features/moderation/use-moderation-items';
import { useUserId } from '@/hooks/use-user-id';
import { ON_WEB } from '@/lib/platform';

export function usePostActions() {
  const queryClient = useQueryClient();
  const userId = useUserId();
  const moderationItems = useModerationItems();

  async function handleDelete(target: Post) {
    const ok = await confirmDestructive({
      title: t('postActions.removeTitle'),
      message: t('postActions.removeMessage'),
      confirmLabel: t('common.delete'),
    });
    if (!ok) return;
    try {
      await deletePost(target);
      queryClient.invalidateQueries({ queryKey: queryKeys.posts() });
      showToast({ message: t('postActions.removed') });
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
    }
  }

  function actionsFor(target: Post): SheetAction[] {
    const share: SheetAction[] = ON_WEB
      ? []
      : [
          {
            label: t('postActions.sendInChat'),
            icon: 'paper-plane-tilt',
            onPress: () => openSharePost(target.id),
          },
        ];
    if (target.author_id === userId) {
      return [
        ...share,
        {
          label: t('postActions.edit'),
          icon: 'pencil-simple',
          onPress: () => router.push({ pathname: '/post/new', params: { edit: target.id } }),
        },
        {
          label: t('postActions.remove'),
          icon: 'trash',
          destructive: true,
          onPress: () => handleDelete(target),
        },
      ];
    }
    const name = target.author?.display_name ?? t('postActions.thePerson');
    return [
      ...share,
      ...moderationItems({
        report: { type: 'post', id: target.id, userId: target.author_id, name },
        reportLabel: t('postActions.report'),
        blockLabel: `${t('common.block')} ${name}`,
      }),
    ];
  }

  return actionsFor;
}

export function PostActionsSheet({ post, onClose }: { post: Post | null; onClose: () => void }) {
  const userId = useUserId();
  const actionsFor = usePostActions();
  return (
    <ActionSheet
      visible={!!post}
      title={post && post.author_id === userId ? t('postActions.mine') : t('postActions.title')}
      onClose={onClose}
      actions={post ? actionsFor(post) : []}
    />
  );
}
