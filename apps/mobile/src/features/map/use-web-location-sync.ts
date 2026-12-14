import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';

import { setSharingUntil, setSharingUntilOnLeave } from '@/features/map/api';
import { useMyLocation } from '@/features/map/hooks';
import { motionFromCoords } from '@/features/map/motion';
import { useForegroundLocationSync } from '@/features/map/use-foreground-location-sync';
import { useSharingExpiry } from '@/features/map/use-sharing-expiry';
import { useUserId } from '@/hooks/use-user-id';
import type { DbRow } from '@/lib/db-types';
import { queryKeys } from '@/lib/query-keys';
import { isWebLease, WEB_LEAVE_MS, webLeaseUntil } from '@/lib/sharing-duration';
import { supabase } from '@/lib/supabase';

type Motion = { moving: boolean; heading: number | null };

const STILL: Motion = { moving: false, heading: null };
const LEASE_RENEW_MS = 60 * 1000;

function usePageVisible() {
  const [visible, setVisible] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setVisible(state !== 'background'));
    return () => sub.remove();
  }, []);
  return visible;
}

function useSharingLease(userId: string | undefined, leased: boolean, visible: boolean) {
  const queryClient = useQueryClient();
  const token = useRef<string | null>(null);

  useEffect(() => {
    if (!userId || !leased || !visible) return;
    let stopped = false;
    async function renew() {
      const until = webLeaseUntil();
      try {
        await setSharingUntil(userId!, until);
      } catch {
        return;
      }
      if (stopped) return;
      queryClient.setQueryData<DbRow<'locations'> | null>(queryKeys.myLocation(userId), (old) =>
        old ? { ...old, sharing_until: until } : old,
      );
      const { data } = await supabase.auth.getSession();
      token.current = data.session?.access_token ?? null;
    }
    renew();
    const timer = setInterval(renew, LEASE_RENEW_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [userId, leased, visible, queryClient]);

  useEffect(() => {
    if (!userId || !leased || typeof window === 'undefined' || !window.addEventListener) return;
    function leave() {
      if (token.current) {
        setSharingUntilOnLeave(userId!, token.current, webLeaseUntil(Date.now(), WEB_LEAVE_MS));
      }
    }
    window.addEventListener('pagehide', leave);
    return () => window.removeEventListener('pagehide', leave);
  }, [userId, leased]);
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
  useSharingLease(userId, sharing && isWebLease(myLocation?.sharing_until), visible);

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
