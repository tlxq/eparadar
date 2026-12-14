import { ON_WEB } from '@/lib/platform';

const KEY = 'reloaded-for-new-version';
const LOOP_WINDOW_MS = 30_000;

function isMissingChunk(error: unknown) {
  return error instanceof Error && error.name === 'AsyncRequireError';
}

export function reloadForNewVersion(error: unknown): boolean {
  if (!ON_WEB || typeof window === 'undefined' || !isMissingChunk(error)) return false;
  const last = Number(window.sessionStorage.getItem(KEY) ?? 0);
  if (Date.now() - last < LOOP_WINDOW_MS) return false;
  window.sessionStorage.setItem(KEY, String(Date.now()));
  window.location.reload();
  return true;
}
