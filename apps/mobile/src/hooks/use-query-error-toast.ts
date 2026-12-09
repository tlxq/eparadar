import { useEffect } from 'react';

import { showToast } from '@/store/toast';
import { t } from '@/i18n';

export function useQueryErrorToast(isError: boolean, message: string, retry: () => unknown) {
  useEffect(() => {
    if (isError) {
      showToast({
        tone: 'error',
        message,
        action: { label: t('common.retry'), onPress: () => retry() },
      });
    }
  }, [isError, message, retry]);
}
