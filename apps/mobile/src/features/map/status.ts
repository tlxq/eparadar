import { t } from '@/i18n';

export const STATUS_MAX_LENGTH = 30;

export const STATUS_PRESETS = t('mapStatus.presets', { returnObjects: true }) as string[];

export type HeatCell = { lat: number; lng: number; people: number };
