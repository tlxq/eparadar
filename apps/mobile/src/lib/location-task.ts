import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import { t } from '@/i18n';
import { Colors } from '@/constants/theme';
import { motionFromCoords } from '@/features/map/motion';
import { upsertLocation } from '@/features/map/api';
import { confirm } from '@/lib/confirm';
import { ON_WEB } from '@/lib/platform';
import { supabase } from '@/lib/supabase';

const LOCATION_TASK_NAME = 'eparadar-background-location';

TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.error('[location-task]', error.message);
    return;
  }
  const { locations } = (data as { locations?: Location.LocationObject[] }) ?? {};
  const latest = locations?.[locations.length - 1];
  if (!latest) return;

  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) return;

  try {
    const sharing = await upsertLocation({
      userId,
      lat: latest.coords.latitude,
      lng: latest.coords.longitude,
      ...motionFromCoords(latest.coords),
    });
    if (!sharing) await stopLocationSharing();
  } catch (err) {
    console.error('[location-task] upsert failed', err);
  }
});

type LocationPermission =
  | { granted: true; background: boolean }
  | { granted: false; reason: string; blocked: boolean; cancelled: boolean };

const EXPLAINER = {
  title: t('sharing.explainerTitle'),
  message: t('sharing.explainer'),
  confirmLabel: t('common.continue'),
  cancelLabel: t('common.cancel'),
  icon: 'map-pin',
} as const;

const BACKGROUND_EXPLAINER = {
  title: t('sharing.backgroundTitle'),
  message: t('sharing.background'),
  confirmLabel: t('common.continue'),
  cancelLabel: t('common.notNow'),
  icon: 'navigation-arrow',
} as const;

function denied(blocked: boolean): LocationPermission {
  return {
    granted: false,
    blocked,
    cancelled: false,
    reason: blocked ? t('sharing.blocked') : t('sharing.denied'),
  };
}

export async function requestLocationPermissions({
  explained = false,
}: { explained?: boolean } = {}): Promise<LocationPermission> {
  let foreground = await Location.getForegroundPermissionsAsync();
  let fresh = false;
  if (foreground.status !== 'granted') {
    if (!foreground.canAskAgain) return denied(true);
    const understood = explained || (await confirm(EXPLAINER));
    if (!understood) {
      return {
        granted: false,
        blocked: false,
        cancelled: true,
        reason: t('sharing.cancelled'),
      };
    }
    foreground = await Location.requestForegroundPermissionsAsync();
    if (foreground.status !== 'granted') return denied(!foreground.canAskAgain);
    fresh = true;
  }
  if (ON_WEB) return { granted: true, background: false };
  let background = await Location.getBackgroundPermissionsAsync();
  if (background.status !== 'granted' && fresh && background.canAskAgain) {
    if (await confirm(BACKGROUND_EXPLAINER)) {
      background = await Location.requestBackgroundPermissionsAsync();
    }
  }
  return { granted: true, background: background.status === 'granted' };
}

type BackgroundResult =
  { granted: true } | { granted: false; blocked: boolean; cancelled: boolean; reason: string };

export async function requestBackgroundLocation(): Promise<BackgroundResult> {
  const current = await Location.getBackgroundPermissionsAsync();
  if (current.status === 'granted') return { granted: true };
  if (!current.canAskAgain) {
    return {
      granted: false,
      blocked: true,
      cancelled: false,
      reason: t('sharing.backgroundBlocked'),
    };
  }
  if (!(await confirm(BACKGROUND_EXPLAINER))) {
    return {
      granted: false,
      blocked: false,
      cancelled: true,
      reason: t('sharing.backgroundCancelled'),
    };
  }
  const result = await Location.requestBackgroundPermissionsAsync();
  if (result.status === 'granted') return { granted: true };
  return {
    granted: false,
    blocked: !result.canAskAgain,
    cancelled: false,
    reason: t('sharing.backgroundDenied'),
  };
}

export async function startLocationSharing(): Promise<void> {
  if (ON_WEB) return;
  const background = await Location.getBackgroundPermissionsAsync();
  if (background.status !== 'granted') return;
  const alreadyStarted = await TaskManager.isTaskRegisteredAsync(LOCATION_TASK_NAME);
  if (alreadyStarted) return;
  await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
    accuracy: Location.Accuracy.Balanced,
    timeInterval: 30000,
    distanceInterval: 50,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: t('sharing.serviceTitle'),
      notificationBody: t('sharing.serviceBody'),
      notificationColor: Colors.dark.brand,
    },
  });
}

async function stopLocationSharing(): Promise<void> {
  const started = await TaskManager.isTaskRegisteredAsync(LOCATION_TASK_NAME);
  if (started) await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
}

export async function stopLocationSharingQuietly(): Promise<void> {
  try {
    await stopLocationSharing();
  } catch {
    return;
  }
}
