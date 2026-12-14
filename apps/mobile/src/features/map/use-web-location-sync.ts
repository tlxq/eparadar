import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';

import { useMyLocation } from '@/features/map/hooks';
import { motionFromCoords } from '@/features/map/motion';
import { useForegroundLocationSync } from '@/features/map/use-foreground-location-sync';
import { useSharingExpiry } from '@/features/map/use-sharing-expiry';
import { useUserId } from '@/hooks/use-user-id';

type Motion = { moving: boolean; heading: number | null };

const STILL: Motion = { moving: false, heading: null };

function usePageVisible() {
  const [visible, setVisible] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setVisible(state !== 'background'));
    return () => sub.remove();
  }, []);
  return visible;
}

export function useWebLocationSync() {
  const userId = useUserId();
  const { data: myLocation } = useMyLocation();
  const sharing = !!myLocation?.sharing_enabled;
  const visible = usePageVisible();
  const watching = sharing && visible;
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [motion, setMotion] = useState<Motion>(STILL);

  useSharingExpiry(sharing ? myLocation?.sharing_until : null);

  useEffect(() => {
    if (!watching) return;
    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;
    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, distanceInterval: 5, timeInterval: 1000 },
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
