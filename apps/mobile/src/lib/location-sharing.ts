import * as Location from 'expo-location';

import { t } from '@/i18n';
import { setLocationSharing, upsertLocation } from '@/features/map/api';
import {
  requestLocationPermissions,
  startLocationSharing,
  stopLocationSharingQuietly,
} from '@/lib/location-task';
import { ON_WEB } from '@/lib/platform';
import { chooseSharingUntil, webLeaseUntil } from '@/lib/sharing-duration';

type EnableResult =
  | { ok: true; background: boolean }
  | { ok: false; reason: string; blocked: boolean; cancelled: boolean };

async function currentPosition() {
  const known = await Location.getLastKnownPositionAsync();
  if (known) return known;
  try {
    return await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  } catch {
    return null;
  }
}

export function sharingStartedMessage(background: boolean) {
  if (ON_WEB) return t('sharing.startedWeb');
  return background ? t('sharing.startedBackground') : t('sharing.startedForeground');
}

export async function enableLocationSharing(
  userId: string,
  options: { explained?: boolean } = {},
): Promise<EnableResult> {
  const permission = await requestLocationPermissions({ explained: options.explained });
  if (!permission.granted) {
    return {
      ok: false,
      reason: permission.reason,
      blocked: permission.blocked,
      cancelled: permission.cancelled,
    };
  }
  const until = ON_WEB ? webLeaseUntil() : await chooseSharingUntil();
  if (until === undefined) {
    return { ok: false, reason: t('sharing.cancelled'), blocked: false, cancelled: true };
  }
  const position = await currentPosition();
  if (!position) {
    return {
      ok: false,
      reason: t('sharing.noPosition'),
      blocked: false,
      cancelled: false,
    };
  }
  await upsertLocation({
    userId,
    lat: position.coords.latitude,
    lng: position.coords.longitude,
    sharingEnabled: true,
    sharingUntil: until,
  });
  if (permission.background) await startLocationSharing();
  return { ok: true, background: permission.background };
}

export async function turnSharingOff(userId: string): Promise<void> {
  try {
    await setLocationSharing(userId, false);
  } finally {
    await stopLocationSharingQuietly();
  }
}
