import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';

import { useUserId } from '@/hooks/use-user-id';
import {
  fetchConversation,
  fetchConversations,
  fetchMessages,
  type Message,
} from '@/features/chat/api';
import { isMuted, isUnread } from '@/lib/chat-state';
import { queryKeys } from '@/lib/query-keys';

export function useConversations() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.conversations(userId),
    queryFn: fetchConversations,
    enabled: !!userId,
  });
}

export function useUnreadChatCount() {
  const userId = useUserId();
  const { data: conversations } = useConversations();
  if (!userId) return 0;
  return (conversations ?? []).filter((conversation) => isUnread(conversation, userId)).length;
}

export function useConversation(conversationId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.conversation(conversationId),
    queryFn: () => fetchConversation(conversationId!),
    enabled: !!conversationId,
  });
}

export function useIsMuted(conversationId: string | undefined) {
  const { data } = useConversations();
  const conversation = data?.find((item) => item.id === conversationId);
  return conversation ? isMuted(conversation) : false;
}

export function useFailedDrafts(conversationId: string | undefined) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.failedMessages(conversationId);
  const { data } = useQuery<Message[]>({
    queryKey,
    queryFn: skipToken,
    initialData: [],
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const update = (change: (current: Message[]) => Message[]) =>
    queryClient.setQueryData<Message[]>(queryKey, (current) => change(current ?? []));
  return {
    failed: data ?? [],
    add: (draft: Message) =>
      update((current) => [...current, { ...draft, pending: false, failed: true }]),
    remove: (draftId: string) => update((current) => current.filter((item) => item.id !== draftId)),
  };
}

export function useMessages(conversationId: string | undefined) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.messages(conversationId);
  return useQuery({
    queryKey,
    queryFn: async () => {
      const rows = await fetchMessages(conversationId!);
      const pending = (queryClient.getQueryData<Message[]>(queryKey) ?? []).filter(
        (message) => message.pending && !rows.some((row) => row.id === message.id),
      );
      return [...rows, ...pending];
    },
    enabled: !!conversationId,
  });
}
