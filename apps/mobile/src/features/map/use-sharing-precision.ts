import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { setLocationApproximate } from '@/features/map/api';
import { useUserId } from '@/hooks/use-user-id';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { showToast } from '@/store/toast';

export function useSharingPrecision(stored: boolean) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<boolean | null>(null);

  async function setApproximate(value: boolean) {
    if (!userId || pending !== null || value === stored) return;
    setPending(value);
    try {
      await setLocationApproximate(userId, value);
      await queryClient.invalidateQueries({ queryKey: queryKeys.myLocation(userId) });
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
    } finally {
      setPending(null);
    }
  }

  return { approximate: pending ?? stored, setApproximate, busy: pending !== null };
}
