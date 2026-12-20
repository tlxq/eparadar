import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import * as Notifications from 'expo-notifications';

import { requestPushPermission } from '@/lib/push-notifications';

type Permission = { granted: boolean; canAskAgain: boolean };

export function useNotificationPermission(userId: string | undefined) {
  const [permission, setPermission] = useState<Permission | null>(null);

  const refresh = useCallback(
    () =>
      Notifications.getPermissionsAsync()
        .then((current) =>
          setPermission({
            granted: current.status === 'granted',
            canAskAgain: current.canAskAgain,
          }),
        )
        .catch(() => {}),
    [],
  );

  useEffect(() => {
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  const turnOn = useCallback(async () => {
    if (permission?.canAskAgain && userId) {
      await requestPushPermission(userId);
      await refresh();
    } else {
      await Linking.openSettings();
    }
  }, [permission, userId, refresh]);

  return { denied: permission !== null && !permission.granted, turnOn };
}
