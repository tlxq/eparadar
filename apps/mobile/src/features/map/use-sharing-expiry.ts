import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useUserId } from '@/hooks/use-user-id';
import { setLocationSharing } from '@/features/map/api';
import { stopLocationSharingQuietly } from '@/lib/location-task';
import { queryKeys } from '@/lib/query-keys';
import { showToast } from '@/store/toast';
import { t } from '@/i18n';

export function useSharingExpiry(until: string | null | undefined) {
  const userId = useUserId();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId || !until) return;
    const timer = setTimeout(
      async () => {
        await stopLocationSharingQuietly();
        await setLocationSharing(userId, false).catch(() => undefined);
        await queryClient.invalidateQueries({ queryKey: queryKeys.myLocation(userId) });
        showToast({ tone: 'info', message: t('sharing.ended') });
      },
      Math.max(0, new Date(until).getTime() - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [userId, until, queryClient]);
}
