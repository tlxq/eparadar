import { useQuery } from '@tanstack/react-query';

import { fetchMyBirthYear } from '@/features/profile/api';
import { useUserId } from '@/hooks/use-user-id';
import { queryKeys } from '@/lib/query-keys';

export function useMyBirthYear() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.birthYear(userId),
    queryFn: () => fetchMyBirthYear(userId!),
    enabled: !!userId,
  });
}
