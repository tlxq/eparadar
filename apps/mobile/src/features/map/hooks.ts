import { useQuery } from '@tanstack/react-query';

import { useUserId } from '@/hooks/use-user-id';
import { fetchFriendLocations, fetchMyLocation } from '@/features/map/api';
import { retryWhileFailed } from '@/lib/retry-while-failed';
import { queryKeys } from '@/lib/query-keys';
import { isVisibleNow, hiddenUntil } from '@/lib/hide-timer';

const FRIEND_LOCATIONS_REFRESH_MS = 60000;

export function useFriendLocations() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.friendLocations(userId),
    queryFn: () => fetchFriendLocations(userId!),
    enabled: !!userId,
    refetchInterval: FRIEND_LOCATIONS_REFRESH_MS,
    select: (locations) => locations.filter((location) => isVisibleNow(location)),
  });
}

export function useMyLocation() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.myLocation(userId),
    queryFn: () => fetchMyLocation(userId!),
    enabled: !!userId,
    refetchInterval: retryWhileFailed(),
    select: (location) =>
      location && location.hidden_until && !hiddenUntil(location)
        ? { ...location, hidden_until: null }
        : location,
  });
}
