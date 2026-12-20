import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
import { useQueryClient } from '@tanstack/react-query';

import { useMyLocation } from '@/features/map/hooks';
import { motionFromCoords } from '@/features/map/motion';
import { useForegroundLocationSync } from '@/features/map/use-foreground-location-sync';
import { useHideExpiry } from '@/features/map/use-hide-expiry';
import { useUserId } from '@/hooks/use-user-id';
import { hiddenUntil } from '@/lib/hide-timer';
import { turnSharingOff } from '@/features/map/location-sharing';
import { ON_WEB } from '@/lib/platform';
import { queryKeys } from '@/lib/query-keys';
import { showToast } from '@/store/toast';
import { t } from '@/i18n';

type Motion = { moving: boolean; heading: number | null };

const STILL: Motion = { moving: false, heading: null };

function useAppVisible() {
  const [visible, setVisible] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setVisible(state !== 'background'));
    return () => sub.remove();
  }, []);
  return visible;
}

export function useLocationSync() {
  const userId = useUserId();
  const { data: myLocation } = useMyLocation();
  const sharing = !!myLocation?.sharing_enabled;
  const hidden = hiddenUntil(myLocation);
  const visible = useAppVisible();
  const watching = sharing && !hidden && visible;
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [motion, setMotion] = useState<Motion>(STILL);

  const queryClient = useQueryClient();

  useHideExpiry(sharing ? hidden : null);

  useEffect(() => {
    if (ON_WEB || !userId || !sharing || !visible) return;
    let cancelled = false;
    Location.getForegroundPermissionsAsync()
      .then(async (permission) => {
        if (cancelled || permission.status === 'granted') return;
        await turnSharingOff(userId);
        await queryClient.invalidateQueries({ queryKey: queryKeys.myLocation(userId) });
        showToast({ tone: 'info', message: t('sharing.permissionLost') });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [userId, sharing, visible, queryClient]);

  useEffect(() => {
    if (!watching) return;
    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;
    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Balanced, distanceInterval: 20, timeInterval: 15000 },
      (update) => {
        setPosition({ lat: update.coords.latitude, lng: update.coords.longitude });
        setMotion(motionFromCoords(update.coords));
      },
    )
      .then((sub) => {
        if (cancelled) sub.remove();
        else subscription = sub;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      subscription?.remove();
      setPosition(null);
    };
  }, [watching]);

  useForegroundLocationSync({ userId, enabled: watching, position, motion });
}
