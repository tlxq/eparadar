import { useQuery } from '@tanstack/react-query';

import { useUserId } from '@/hooks/use-user-id';
import { fetchProfile } from '@/lib/profile';
import { queryKeys } from '@/lib/query-keys';

export function useProfile() {
  return usePersonProfile(useUserId());
}

export function usePersonProfile(userId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: () => fetchProfile(userId!),
    enabled: !!userId,
  });
}
