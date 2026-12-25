import type { Session } from '@supabase/supabase-js';

import { useMapFilters } from '@/store/map-filters';
import { clearImageCaches } from '@/lib/image-cache';
import { queryClient } from '@/lib/queryClient';
import { startQueryPersistence, stopQueryPersistence, wipeSavedQueries } from '@/lib/query-persist';
import { useAuthStore } from '@/store/auth';

export function applySession(next: Session | null): Promise<void> {
  const previous = useAuthStore.getState().session;
  const changed = !!previous && previous.user.id !== next?.user.id;
  if (changed) {
    stopQueryPersistence();
    queryClient.clear();
    clearImageCaches();
    useMapFilters.getState().reset();
  }
  if (!next || changed) void wipeSavedQueries();
  useAuthStore.getState().setSession(next);
  return next ? startQueryPersistence(queryClient, next.user.id) : Promise.resolve();
}
