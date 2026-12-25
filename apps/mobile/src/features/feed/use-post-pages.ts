import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query';

import { POSTS_PAGE_SIZE, type Post } from '@/features/feed/api';

export function usePostPages(
  queryKey: QueryKey,
  fetchPage: (page: number) => Promise<Post[]>,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === POSTS_PAGE_SIZE ? pages.length : undefined,
    enabled,
  });
}
