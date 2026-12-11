import { useQuery } from '@tanstack/react-query';

import { useUserId } from '@/hooks/use-user-id';
import { fetchConversation, fetchConversations } from '@/features/chat/api';
import { isMuted } from '@/lib/chat-state';
import { queryKeys } from '@/lib/query-keys';

export function useConversations() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.conversations(userId),
    queryFn: fetchConversations,
    enabled: !!userId,
  });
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
