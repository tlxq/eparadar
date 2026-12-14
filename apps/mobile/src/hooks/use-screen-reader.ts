import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { ON_WEB } from '@/lib/platform';

export function useScreenReader() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (ON_WEB) return;
    let active = true;
    AccessibilityInfo.isScreenReaderEnabled().then((value) => {
      if (active) setEnabled(value);
    });
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setEnabled);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return enabled;
}
