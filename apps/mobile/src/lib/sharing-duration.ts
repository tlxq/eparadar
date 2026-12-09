import { t } from '@/i18n';
import { choose } from '@/lib/choose';
import { clockText } from '@/lib/time';

const HOUR_MS = 60 * 60 * 1000;
const DURATIONS = [HOUR_MS, 8 * HOUR_MS, null] as const;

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
        icon: 'time-outline',
        hint: t('sharing.endsAt', { time: clockText(new Date(now + HOUR_MS)) }),
      },
      {
        label: t('sharing.eightHours'),
        icon: 'hourglass-outline',
        hint: t('sharing.endsAt', { time: clockText(new Date(now + 8 * HOUR_MS)) }),
      },
      { label: t('sharing.untilOff'), icon: 'infinite-outline', hint: t('sharing.untilOffHint') },
    ],
  });
  if (index === null) return undefined;
  const duration = DURATIONS[index];
  return duration === null ? null : new Date(Date.now() + duration).toISOString();
}
