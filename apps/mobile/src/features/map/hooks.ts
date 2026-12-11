import { useQuery } from '@tanstack/react-query';
import { Platform } from 'react-native';

import { useUserId } from '@/hooks/use-user-id';
import { fetchFriendLocations, fetchMyLocation } from '@/features/map/api';
import { queryKeys } from '@/lib/query-keys';
import { isSharingNow } from '@/lib/sharing-duration';

const FRIEND_LOCATIONS_REFRESH_MS = 60000;

export function useFriendLocations() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.friendLocations(userId),
    queryFn: () => fetchFriendLocations(userId!),
    enabled: !!userId && Platform.OS !== 'web',
    refetchInterval: FRIEND_LOCATIONS_REFRESH_MS,
    select: (locations) => locations.filter((location) => isSharingNow(location)),
  });
}

export function useMyLocation() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.myLocation(userId),
    queryFn: () => fetchMyLocation(userId!),
    enabled: !!userId,
    select: (location) =>
      location && location.sharing_enabled && !isSharingNow(location)
        ? { ...location, sharing_enabled: false, sharing_until: null }
        : location,
  });
}
