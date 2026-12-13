import { useEffect } from 'react';
import { BackHandler } from 'react-native';

export function useBackClose(active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [active, onClose]);
}
