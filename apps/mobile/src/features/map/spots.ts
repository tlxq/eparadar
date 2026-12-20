import type { Database } from '@/lib/database.types';
import { t } from '@/i18n';

export type Spot = Database['public']['Tables']['spots']['Row'];
export type SpotPhotoRow = Database['public']['Tables']['spot_photos']['Row'];
export type SpotPhoto = SpotPhotoRow & {
  url: string | null;
  author: { display_name: string } | null;
};

export type SpotKind = 'ragg' | 'varning';
export type WarningType = 'vagarbete' | 'halka' | 'grop' | 'avstangt';

export const WARNING_TYPES: { key: WarningType; label: string }[] = [
  { key: 'vagarbete', label: t('warningTypes.vagarbete') },
  { key: 'halka', label: t('warningTypes.halka') },
  { key: 'grop', label: t('warningTypes.grop') },
  { key: 'avstangt', label: t('warningTypes.avstangt') },
];

const HERE_NOW_RADIUS_M = 100;

function warningLabel(type: string | null): string {
  return WARNING_TYPES.find((warning) => warning.key === type)?.label ?? t('words.warning');
}

export function spotTitle(spot: Pick<Spot, 'kind' | 'name' | 'warning_type'>): string {
  return spot.kind === 'ragg' ? (spot.name ?? t('words.ragga')) : warningLabel(spot.warning_type);
}

export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
}

export function countHereNow(
  spot: { lat: number; lng: number },
  people: { lat: number; lng: number }[],
): number {
  return people.filter((person) => distanceMeters(spot, person) <= HERE_NOW_RADIUS_M).length;
}

export type WarningVotes = { stillThere: number; gone: number; myVote: boolean | null };

export const WARNING_CLEAR_VOTES = 5;
