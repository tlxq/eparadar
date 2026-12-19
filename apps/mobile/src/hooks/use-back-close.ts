import { useEffect } from 'react';
import { BackHandler } from 'react-native';

import { ON_WEB } from '@/lib/platform';

export function useBackClose(active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active || ON_WEB) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [active, onClose]);
}
