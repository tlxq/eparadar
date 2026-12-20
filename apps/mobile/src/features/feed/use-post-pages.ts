import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query';

import { POSTS_PAGE_SIZE, type Post } from '@/features/feed/api';
import { SIGNED_URL_REFRESH_MS } from '@/lib/queryClient';

export function usePostPages(
  queryKey: QueryKey,
  fetchPage: (page: number) => Promise<Post[]>,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    refetchInterval: SIGNED_URL_REFRESH_MS,
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === POSTS_PAGE_SIZE ? pages.length : undefined,
    enabled,
  });
}
