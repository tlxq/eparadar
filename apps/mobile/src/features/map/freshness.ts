import { MINUTE_MS } from '@/lib/time';

export const FRESH_MS = 5 * MINUTE_MS;

export function isPositionFresh(updatedAt: string | number | null | undefined, now = Date.now()) {
  if (updatedAt == null) return false;
  const at = typeof updatedAt === 'number' ? updatedAt : new Date(updatedAt).getTime();
  return Number.isFinite(at) && now - at < FRESH_MS;
}
