import { useCallback } from 'react';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';

import { t } from '@/i18n';
import {
  addComment,
  addPostReaction,
  deleteComment,
  fetchComments,
  fetchMapPosts,
  fetchPost,
  removePostReaction,
  type Post,
  type PostComment,
  type PostReaction,
} from '@/features/feed/api';
import { useProfile } from '@/features/profile/hooks';
import { useUserId } from '@/hooks/use-user-id';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { SIGNED_URL_REFRESH_MS } from '@/lib/queryClient';
import { showToast, showUndoToast } from '@/store/toast';

type PostCache = Post | Post[] | InfiniteData<Post[]> | number | null | undefined;

function patchPosts(queryClient: QueryClient, postId: string, patch: (post: Post) => Post) {
  const apply = (post: Post) => (post.id === postId ? patch(post) : post);
  queryClient.setQueriesData<PostCache>({ queryKey: queryKeys.posts() }, (data) => {
    if (!data || typeof data !== 'object') return data;
    if (Array.isArray(data)) return data.map(apply);
    if ('pages' in data) return { ...data, pages: data.pages.map((page) => page.map(apply)) };
    if ('reactions' in data) return apply(data);
    return data;
  });
}

export function usePost(postId: string | undefined, staleTime = 0) {
  return useQuery({
    queryKey: queryKeys.post(postId),
    queryFn: () => fetchPost(postId!),
    enabled: !!postId,
    staleTime,
    refetchInterval: SIGNED_URL_REFRESH_MS,
  });
}

export function usePostReaction() {
  const queryClient = useQueryClient();
  const userId = useUserId();
  const { data: profile } = useProfile();

  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: queryKeys.posts() }),
    [queryClient],
  );

  return useCallback(
    async (post: Post, emoji: string) => {
      if (!userId) return;
      const mine = post.reactions.some((r) => r.user_id === userId && r.emoji === emoji);
      if (mine) {
        patchPosts(queryClient, post.id, (p) => ({
          ...p,
          reactions: p.reactions.filter((r) => !(r.user_id === userId && r.emoji === emoji)),
        }));
        showUndoToast({
          message: t('reactions.removed', { emoji }),
          onUndo: refresh,
          onCommit: async () => {
            try {
              await removePostReaction(post.id, userId, emoji);
            } catch (error) {
              showToast({ tone: 'error', message: getErrorMessage(error) });
            }
            refresh();
          },
        });
        return;
      }
      const added: PostReaction = {
        user_id: userId,
        emoji,
        profile: profile
          ? { id: profile.id, display_name: profile.display_name, avatar_url: profile.avatar_url }
          : null,
      };
      patchPosts(queryClient, post.id, (p) => ({ ...p, reactions: [...p.reactions, added] }));
      try {
        await addPostReaction(post.id, userId, emoji);
      } catch (error) {
        showToast({ tone: 'error', message: getErrorMessage(error) });
        refresh();
      }
    },
    [queryClient, userId, profile, refresh],
  );
}

export function useMapPosts(enabled = true) {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.mapPosts(),
    queryFn: fetchMapPosts,
    enabled: !!userId && enabled,
    refetchInterval: SIGNED_URL_REFRESH_MS,
  });
}

export function useComments(postId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.postComments(postId),
    queryFn: () => fetchComments(postId!),
    enabled: !!postId,
    staleTime: 0,
  });
}

export function useAddComment(postId: string) {
  const queryClient = useQueryClient();
  const userId = useUserId();
  return useMutation({
    mutationFn: async (body: string) => {
      if (!userId) throw new Error('not signed in');
      await addComment({ postId, authorId: userId, body });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.postComments(postId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.posts() });
    },
    onError: (error) => showToast({ tone: 'error', message: getErrorMessage(error) }),
  });
}

export function useDeleteComment(postId: string) {
  const queryClient = useQueryClient();

  return useCallback(
    (comment: PostComment) => {
      const key = queryKeys.postComments(postId);
      const refresh = () => {
        queryClient.invalidateQueries({ queryKey: key });
        queryClient.invalidateQueries({ queryKey: queryKeys.posts() });
      };
      queryClient.setQueryData<PostComment[]>(key, (list) =>
        list?.filter((c) => c.id !== comment.id),
      );
      patchPosts(queryClient, postId, (p) => ({
        ...p,
        comments: [{ count: Math.max(0, (p.comments?.[0]?.count ?? 1) - 1) }],
      }));
      showUndoToast({
        message: t('comments.removed'),
        onUndo: refresh,
        onCommit: async () => {
          try {
            await deleteComment(comment.id);
          } catch (error) {
            showToast({ tone: 'error', message: getErrorMessage(error) });
          }
          refresh();
        },
      });
    },
    [queryClient, postId],
  );
}
