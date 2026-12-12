import type { Session } from '@supabase/supabase-js';

import { stopLocationSharingQuietly } from '@/lib/location-task';

type AuthSource = {
  onAuthStateChange: (callback: (event: string, session: Session | null) => void) => {
    data: { subscription: { unsubscribe: () => void } };
  };
};

export function stopSharingWhenSignedOut(auth: AuthSource): () => void {
  let userId: string | undefined;
  const { data } = auth.onAuthStateChange((_event, session) => {
    const nextId = session?.user.id;
    if (!session || (userId !== undefined && nextId !== userId)) void stopLocationSharingQuietly();
    userId = nextId;
  });
  return () => data.subscription.unsubscribe();
}
