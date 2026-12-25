import { useEffect } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchHasNewNotifications,
  fetchNotifications,
  fetchNotificationsSeenUntil,
  markNotificationsSeen,
  NOTIFICATIONS_PAGE_SIZE,
  type NotificationItem,
} from '@/features/notifications/api';
import { useUserId } from '@/hooks/use-user-id';
import { queryKeys } from '@/lib/query-keys';
import { MINUTE_MS } from '@/lib/time';

const DOT_REFRESH_MS = 2 * MINUTE_MS;

export function useHasNewNotifications(): boolean {
  const userId = useUserId();
  const { data } = useQuery({
    queryKey: queryKeys.notificationsDot(userId),
    queryFn: fetchHasNewNotifications,
    enabled: !!userId,
    refetchInterval: DOT_REFRESH_MS,
    retry: false,
  });
  return data === true;
}

export function useNotificationPages() {
  const userId = useUserId();
  return useInfiniteQuery({
    queryKey: queryKeys.notifications(userId),
    queryFn: ({ pageParam }) => fetchNotifications(pageParam),
    initialPageParam: null as { createdAt: string; id: string } | null,
    getNextPageParam: (lastPage) => {
      const last = lastPage[lastPage.length - 1];
      return lastPage.length === NOTIFICATIONS_PAGE_SIZE && last
        ? { createdAt: last.createdAt, id: last.id }
        : undefined;
    },
    enabled: !!userId,
  });
}

export function useMarkNotificationsSeen() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationsSeen,
    onSuccess: () => queryClient.setQueryData(queryKeys.notificationsDot(userId), false),
  });
}

export function useNewSinceOpened(listLoaded: boolean) {
  const userId = useUserId();
  const { mutate: markSeen } = useMarkNotificationsSeen();
  const seen = useQuery({
    queryKey: queryKeys.notificationsSeen(userId),
    queryFn: () => fetchNotificationsSeenUntil(userId!),
    enabled: !!userId,
    gcTime: 0,
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const openedAfter = seen.isSuccess
    ? seen.data
      ? Date.parse(seen.data)
      : 0
    : seen.isError
      ? seen.errorUpdatedAt
      : null;

  useEffect(() => {
    if (listLoaded && openedAfter !== null) markSeen();
  }, [listLoaded, openedAfter, markSeen]);

  return (item: NotificationItem) =>
    openedAfter !== null && Date.parse(item.createdAt) > openedAfter;
}
