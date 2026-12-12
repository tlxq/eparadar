import type { Session } from '@supabase/supabase-js';

import { stopLocationSharingQuietly } from '@/lib/location-task';

type AuthSource = {
  onAuthStateChange: (callback: (event: string, session: Session | null) => void) => {
    data: { subscription: { unsubscribe: () => void } };
  };
};

export function stopSharingWhenSignedOut(auth: AuthSource): () => void {
  const { data } = auth.onAuthStateChange((_event, session) => {
    if (!session) void stopLocationSharingQuietly();
  });
  return () => data.subscription.unsubscribe();
}
