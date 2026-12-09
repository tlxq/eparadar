import { t } from '@/i18n';
import { supabase } from '@/lib/supabase';

export const SIGNED_URL_TTL_S = 60 * 60;

export async function signedUrls(bucket: string, paths: string[]): Promise<Map<string, string>> {
  if (paths.length === 0) return new Map();
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrls(paths, SIGNED_URL_TTL_S);
  if (error) throw error;
  const byPath = new Map<string, string>();
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) byPath.set(item.path, item.signedUrl);
  }
  return byPath;
}

type Waiter = { resolve: (url: string) => void; reject: (error: unknown) => void };

const queues = new Map<string, Map<string, Waiter[]>>();

async function flush(bucket: string) {
  const queue = queues.get(bucket);
  queues.delete(bucket);
  if (!queue) return;
  try {
    const urls = await signedUrls(bucket, [...queue.keys()]);
    for (const [path, waiters] of queue) {
      const url = urls.get(path);
      for (const waiter of waiters) {
        if (url) waiter.resolve(url);
        else waiter.reject(new Error(t('errors.noSignedUrl', { path })));
      }
    }
  } catch (error) {
    for (const waiters of queue.values()) for (const waiter of waiters) waiter.reject(error);
  }
}

export function signedUrlBatched(bucket: string, path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    let queue = queues.get(bucket);
    if (!queue) {
      queue = new Map();
      queues.set(bucket, queue);
      setTimeout(() => void flush(bucket), 0);
    }
    const waiters = queue.get(path) ?? [];
    waiters.push({ resolve, reject });
    queue.set(path, waiters);
  });
}

export function storagePathFromPublicUrl(bucket: string, url: string | null): string | null {
  if (!url) return null;
  const marker = `/object/public/${bucket}/`;
  const index = url.indexOf(marker);
  if (index === -1) return null;
  return decodeURIComponent(url.slice(index + marker.length).split('?')[0]);
}

export async function removeStoredFile(bucket: string, url: string | null) {
  const path = storagePathFromPublicUrl(bucket, url);
  if (path) await supabase.storage.from(bucket).remove([path]);
}
