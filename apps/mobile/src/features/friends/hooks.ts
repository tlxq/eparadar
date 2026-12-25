import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  blockUser,
  unblockUser,
  fetchBlocked,
  fetchFriends,
  fetchOutgoingRequests,
  fetchPendingRequests,
  fetchSuggestedPolare,
  fetchSuggestMe,
  hideSuggestion,
  setSuggestMe,
  respondToFriendRequest,
  sendFriendRequest,
} from '@/features/friends/api';
import {
  friendRequestPermissionReason,
  friendRequestToast,
} from '@/features/friends/friend-request';
import { forgetPerson } from '@/features/friends/forget-person';
import { useUndoableRemoval } from '@/features/friends/use-undoable-removal';
import { useRealtimeTable } from '@/hooks/use-realtime-table';
import { useUserId } from '@/hooks/use-user-id';
import { getErrorMessage } from '@/lib/errors';
import { haptic } from '@/lib/haptics';
import { clearImageCaches } from '@/lib/image-cache';
import { maybeRequestNotificationPermission } from '@/lib/push-notifications';
import { queryKeys } from '@/lib/query-keys';
import { showToast } from '@/store/toast';
import { t } from '@/i18n';

export function useFriends() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.friends(userId),
    queryFn: () => fetchFriends(userId!),
    enabled: !!userId,
  });
}

export function useBlockedUsers() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.blocked(userId),
    queryFn: () => fetchBlocked(userId!),
    enabled: !!userId,
  });
}

export function useFriendRequests() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.friendRequests(userId),
    queryFn: () => fetchPendingRequests(userId!),
    enabled: !!userId,
  });
}

export function useOutgoingRequests() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.outgoingRequests(userId),
    queryFn: () => fetchOutgoingRequests(userId!),
    enabled: !!userId,
  });
}

export function useSuggestedPolare() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.suggestedPolare(userId),
    queryFn: fetchSuggestedPolare,
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useHideSuggestion() {
  const userId = useUserId();
  const removeWithUndo = useUndoableRemoval(queryKeys.suggestedPolare(userId));
  return (person: { id: string; display_name: string }) =>
    removeWithUndo({
      id: person.id,
      message: t('friends.suggestionHidden', { name: person.display_name }),
      commit: () => hideSuggestion(userId!, person.id),
      errorMessage: t('friends.suggestionHideFailed'),
    });
}

export function useSuggestMe() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.suggestMe(userId),
    queryFn: () => fetchSuggestMe(userId!),
    enabled: !!userId,
  });
}

export function useSetSuggestMe() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const key = queryKeys.suggestMe(userId);

  return useMutation({
    mutationFn: (suggestMe: boolean) => setSuggestMe(userId!, suggestMe),
    onMutate: async (suggestMe) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<boolean>(key);
      queryClient.setQueryData(key, suggestMe);
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous !== undefined) queryClient.setQueryData(key, context.previous);
      showToast({ tone: 'error', message: getErrorMessage(error) });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

export function useHasNoPolare() {
  const friends = useFriends().data;
  const incoming = useFriendRequests().data;
  const outgoing = useOutgoingRequests().data;
  return friends?.length === 0 && incoming?.length === 0 && outgoing?.length === 0;
}

export function useBlockUser() {
  const queryClient = useQueryClient();
  const userId = useUserId();

  return useMutation({
    mutationFn: (targetUserId: string) => blockUser(targetUserId),
    onSuccess: (_data, targetUserId) => {
      void clearImageCaches();
      forgetPerson(queryClient, userId, targetUserId);
      return queryClient.invalidateQueries();
    },
  });
}

export function useUnblockUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (targetUserId: string) => unblockUser(targetUserId),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useSendFriendRequest() {
  const userId = useUserId();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId: targetUserId }: { userId: string; name: string }) =>
      sendFriendRequest(targetUserId),
    onSuccess: (row, { name }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.outgoingRequests(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.friends(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.friendRequests(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.suggestedPolare(userId) });
      showToast({ tone: 'success', message: friendRequestToast(row.status, name) });
      if (userId)
        maybeRequestNotificationPermission(userId, friendRequestPermissionReason(row.status));
    },
    onError: (error) => showToast({ tone: 'error', message: getErrorMessage(error) }),
  });
}

export function useAcceptFriendRequest() {
  const userId = useUserId();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ requestId }: { requestId: string; name: string }) =>
      respondToFriendRequest(requestId, true),
    onSuccess: (_data, { name }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.friends(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.friendRequests(userId) });
      haptic('friendAccepted');
      showToast({ tone: 'success', message: t('friends.nowFriends', { name }) });
      if (userId) maybeRequestNotificationPermission(userId, 'friend_accepted');
    },
    onError: () => showToast({ tone: 'error', message: t('friends.respondFailed') }),
  });
}

export function useDeclineFriendRequest() {
  const userId = useUserId();
  const removeWithUndo = useUndoableRemoval(queryKeys.friendRequests(userId));

  return function declineRequest({ requestId, name }: { requestId: string; name: string }) {
    removeWithUndo({
      id: requestId,
      message: t('friends.declined', { name }),
      commit: () => respondToFriendRequest(requestId, false),
      errorMessage: t('friends.declineFailed'),
    });
  };
}

export function useFriendshipsLive(userId: string | undefined) {
  const queryClient = useQueryClient();

  function invalidateFriendships() {
    queryClient.invalidateQueries({ queryKey: queryKeys.friends(userId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.friendRequests(userId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.outgoingRequests(userId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.friendLocations(userId) });
    queryClient.invalidateQueries({
      queryKey: queryKeys.suggestedPolare(userId),
      refetchType: 'none',
    });
  }

  useRealtimeTable({
    channelName: `friendships:requester:${userId}`,
    table: 'friendships',
    filter: `requester_id=eq.${userId}`,
    enabled: !!userId,
    onChange: invalidateFriendships,
  });

  useRealtimeTable({
    channelName: `friendships:addressee:${userId}`,
    table: 'friendships',
    filter: `addressee_id=eq.${userId}`,
    enabled: !!userId,
    onChange: invalidateFriendships,
  });
}
