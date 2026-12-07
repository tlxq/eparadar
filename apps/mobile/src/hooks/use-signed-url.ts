import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query-keys';
import { SIGNED_URL_REFRESH_MS } from '@/lib/queryClient';
import { signedUrl } from '@/lib/storage';

type PrivateBucket = 'car-photos' | 'chat-images' | 'group-avatars';

export function useSignedUrl(bucket: PrivateBucket, path: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.signedUrl(bucket, path),
    queryFn: () => signedUrl(bucket, path!),
    enabled: !!path,
    staleTime: SIGNED_URL_REFRESH_MS,
    refetchInterval: SIGNED_URL_REFRESH_MS,
  });
}
