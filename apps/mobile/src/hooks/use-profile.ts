import { useQuery } from '@tanstack/react-query';

import { useUserId } from '@/hooks/use-user-id';
import { fetchProfile } from '@/lib/profile';
import { queryKeys } from '@/lib/query-keys';
import { retryWhileFailed } from '@/lib/retry-while-failed';

export function useProfile() {
  return useQuery({ ...profileQuery(useUserId()), refetchInterval: retryWhileFailed() });
}

export function usePersonProfile(userId: string | undefined) {
  return useQuery(profileQuery(userId));
}

function profileQuery(userId: string | undefined) {
  return {
    queryKey: queryKeys.profile(userId),
    queryFn: () => fetchProfile(userId!),
    enabled: !!userId,
  };
}
