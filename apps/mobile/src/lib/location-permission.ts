import * as Location from 'expo-location';

import { t } from '@/i18n';
import { confirm } from '@/lib/confirm';

type LocationPermission =
  { granted: true } | { granted: false; reason: string; blocked: boolean; cancelled: boolean };

const EXPLAINER = {
  title: t('sharing.explainerTitle'),
  message: t('sharing.explainer'),
  confirmLabel: t('common.continue'),
  cancelLabel: t('common.cancel'),
  icon: 'map-pin',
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
  const current = await Location.getForegroundPermissionsAsync();
  if (current.status === 'granted') return { granted: true };
  if (!current.canAskAgain) return denied(true);
  const understood = explained || (await confirm(EXPLAINER));
  if (!understood) {
    return { granted: false, blocked: false, cancelled: true, reason: t('sharing.cancelled') };
  }
  const result = await Location.requestForegroundPermissionsAsync();
  if (result.status !== 'granted') return denied(!result.canAskAgain);
  return { granted: true };
}
