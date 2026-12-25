import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import type { Post } from '@/features/feed/api';
import type { Friendship } from '@/features/friends/api';
import type { Conversation } from '@/lib/chat-state';
import type { ProfileSummary } from '@/lib/profile';
import { queryKeys } from '@/lib/query-keys';
import { flushSavedQueries } from '@/lib/query-persist';

export function forgetPerson(
  queryClient: QueryClient,
  myUserId: string | undefined,
  personId: string,
) {
  queryClient.setQueryData<InfiniteData<Post[]>>(
    queryKeys.posts(),
    (data) =>
      data?.pages && {
        ...data,
        pages: data.pages.map((page) =>
          page
            .filter((post) => post.author_id !== personId)
            .map((post) => ({
              ...post,
              reactions: post.reactions.filter((reaction) => reaction.user_id !== personId),
            })),
        ),
      },
  );
  queryClient.setQueryData<Conversation[]>(queryKeys.conversations(myUserId), (data) =>
    data?.filter(
      (conversation) =>
        conversation.is_group ||
        !conversation.conversation_members.some((member) => member.user_id === personId),
    ),
  );
  const withoutPerson = (data: Friendship[] | undefined) =>
    data?.filter((row) => row.requester_id !== personId && row.addressee_id !== personId);
  for (const key of [
    queryKeys.friends(myUserId),
    queryKeys.friendRequests(myUserId),
    queryKeys.outgoingRequests(myUserId),
  ]) {
    queryClient.setQueryData<Friendship[]>(key, withoutPerson);
  }
  queryClient.setQueryData<(ProfileSummary & { mutual_count: number })[]>(
    queryKeys.suggestedPolare(myUserId),
    (data) => data?.filter((person) => person.id !== personId),
  );
  void flushSavedQueries();
}
