import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useUserId } from '@/hooks/use-user-id';
import { queryKeys } from '@/lib/query-keys';
import { showToast } from '@/store/toast';
import { t } from '@/i18n';

export function useHideExpiry(until: string | null | undefined) {
  const userId = useUserId();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId || !until) return;
    const timer = setTimeout(
      async () => {
        await queryClient.invalidateQueries({ queryKey: queryKeys.myLocation(userId) });
        showToast({ tone: 'info', message: t('hide.shownAgain') });
      },
      Math.max(0, new Date(until).getTime() - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [userId, until, queryClient]);
}
