import { useCallback, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export function useOnceHint(key: string) {
  const [visible, setVisible] = useState(false);

  const show = useCallback(async () => {
    try {
      if (await AsyncStorage.getItem(key)) return;
      await AsyncStorage.setItem(key, '1');
    } catch {
      return;
    }
    setVisible(true);
  }, [key]);

  const dismiss = useCallback(() => setVisible(false), []);

  return { visible, show, dismiss };
}
