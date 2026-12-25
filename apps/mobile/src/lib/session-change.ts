import type { Session } from '@supabase/supabase-js';

import { useMapFilters } from '@/store/map-filters';
import { clearImageCaches } from '@/lib/image-cache';
import { queryClient } from '@/lib/queryClient';
import { useAuthStore } from '@/store/auth';

export function applySession(next: Session | null) {
  const previous = useAuthStore.getState().session;
  if (previous && previous.user.id !== next?.user.id) {
    queryClient.clear();
    clearImageCaches();
    useMapFilters.getState().reset();
  }
  useAuthStore.getState().setSession(next);
}
