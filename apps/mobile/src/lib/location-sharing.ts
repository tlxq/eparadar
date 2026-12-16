import * as Location from 'expo-location';

import { t } from '@/i18n';
import { setLocationSharing, upsertLocation } from '@/features/map/api';
import { currentPosition } from '@/lib/current-position';
import { requestLocationPermissions } from '@/lib/location-permission';
import { ON_WEB } from '@/lib/platform';

type EnableResult =
  { ok: true } | { ok: false; reason: string; blocked: boolean; cancelled: boolean };

async function sharingPosition() {
  const known = await Location.getLastKnownPositionAsync().catch(() => null);
  return known ?? (await currentPosition());
}

export function sharingStartedMessage() {
  return ON_WEB ? t('sharing.startedWeb') : t('sharing.started');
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
  const position = await sharingPosition();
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
    hiddenUntil: null,
  });
  return { ok: true };
}

export async function turnSharingOff(userId: string): Promise<void> {
  await setLocationSharing(userId, false);
}
