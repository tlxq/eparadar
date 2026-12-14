import { t } from '@/i18n';
import { choose } from '@/lib/choose';
import { clockText } from '@/lib/time';

const HOUR_MS = 60 * 60 * 1000;
const DURATIONS = [HOUR_MS, 8 * HOUR_MS, null] as const;
const WEB_LEASE_MS = 2 * 60 * 1000;
export const WEB_LEAVE_MS = 15 * 1000;

export function webLeaseUntil(now = Date.now(), lease = WEB_LEASE_MS): string {
  return new Date(now + lease).toISOString();
}

export function isWebLease(until: string | null | undefined, now = Date.now()): boolean {
  if (!until) return false;
  const left = new Date(until).getTime() - now;
  return left > 0 && left <= WEB_LEASE_MS + 30 * 1000;
}

export function isSharingNow(
  location: { sharing_enabled: boolean; sharing_until: string | null } | null | undefined,
  now = Date.now(),
): boolean {
  if (!location?.sharing_enabled) return false;
  return !location.sharing_until || new Date(location.sharing_until).getTime() > now;
}

export function sharingEndText(until: string | null | undefined): string | null {
  return until ? clockText(new Date(until)) : null;
}

export async function chooseSharingUntil(): Promise<string | null | undefined> {
  const now = Date.now();
  const index = await choose({
    title: t('sharing.durationTitle'),
    options: [
      {
        label: t('sharing.oneHour'),
        icon: 'clock',
        hint: t('sharing.endsAt', { time: clockText(new Date(now + HOUR_MS)) }),
      },
      {
        label: t('sharing.eightHours'),
        icon: 'hourglass',
        hint: t('sharing.endsAt', { time: clockText(new Date(now + 8 * HOUR_MS)) }),
      },
      { label: t('sharing.untilOff'), icon: 'infinity', hint: t('sharing.untilOffHint') },
    ],
  });
  if (index === null) return undefined;
  const duration = DURATIONS[index];
  return duration === null ? null : new Date(Date.now() + duration).toISOString();
}
