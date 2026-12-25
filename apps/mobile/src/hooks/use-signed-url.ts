import { useMemo } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query-keys';
import { SIGNED_URL_REFRESH_MS } from '@/lib/queryClient';
import { signedUrlBatched } from '@/lib/storage';

type PrivateBucket = 'avatars' | 'car-photos' | 'chat-images' | 'group-avatars' | 'post-images';

function signedUrlQuery(bucket: PrivateBucket, path: string | null | undefined) {
  return {
    queryKey: queryKeys.signedUrl(bucket, path),
    queryFn: () => signedUrlBatched(bucket, path!),
    enabled: !!path,
    staleTime: SIGNED_URL_REFRESH_MS,
    refetchInterval: SIGNED_URL_REFRESH_MS,
  };
}

export function useSignedUrl(bucket: PrivateBucket, path: string | null | undefined) {
  return useQuery(signedUrlQuery(bucket, path));
}

export type SignedPhoto = { retry: () => void } & (
  | { state: 'none'; url: null }
  | { state: 'pending'; url: null }
  | { state: 'failed'; url: null }
  | { state: 'ready'; url: string }
);

export function useSignedPhoto(
  bucket: PrivateBucket,
  path: string | null | undefined,
): SignedPhoto {
  const { data, isError, refetch } = useQuery(signedUrlQuery(bucket, path));
  const retry = () => void refetch();
  if (!path) return { state: 'none', url: null, retry };
  if (data) return { state: 'ready', url: data, retry };
  return { state: isError ? 'failed' : 'pending', url: null, retry };
}

export function useSignedUrls(
  bucket: PrivateBucket,
  paths: (string | null | undefined)[],
): Map<string, string> {
  const unique = [...new Set(paths.filter((path): path is string => !!path))].sort();
  const urls = useQueries({ queries: unique.map((path) => signedUrlQuery(bucket, path)) }).map(
    (result) => result.data ?? '',
  );
  const pathKey = unique.join('\n');
  const urlKey = urls.join('\n');
  return useMemo(() => {
    const byPath = new Map<string, string>();
    if (!pathKey) return byPath;
    const signed = urlKey.split('\n');
    pathKey.split('\n').forEach((path, index) => {
      if (signed[index]) byPath.set(path, signed[index]);
    });
    return byPath;
  }, [pathKey, urlKey]);
}
