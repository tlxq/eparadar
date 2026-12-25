import { t } from '@/i18n';
import { choose } from '@/lib/choose';
import { clockText, HOUR_MS } from '@/lib/time';

const DURATIONS = [3 * HOUR_MS, 24 * HOUR_MS, null] as const;

type Sharing = { sharing_enabled: boolean; hidden_until: string | null };

export function hiddenUntil(location: Sharing | null | undefined, now = Date.now()): string | null {
  const until = location?.hidden_until;
  return until && new Date(until).getTime() > now ? until : null;
}

export function isVisibleNow(location: Sharing | null | undefined, now = Date.now()): boolean {
  return !!location?.sharing_enabled && !hiddenUntil(location, now);
}

export type Visibility = 'visible' | 'hidden' | 'unknown';

export function visibilityOf(location: Sharing | null | undefined, now = Date.now()): Visibility {
  if (location === undefined) return 'unknown';
  return isVisibleNow(location, now) ? 'visible' : 'hidden';
}

export function hiddenUntilText(until: string | null | undefined): string | null {
  return until ? clockText(new Date(until)) : null;
}

export async function chooseHideUntil(): Promise<string | null | undefined> {
  const now = Date.now();
  const index = await choose({
    title: t('hide.title'),
    options: [
      {
        label: t('hide.threeHours'),
        icon: 'clock',
        hint: t('hide.endsAt', { time: clockText(new Date(now + 3 * HOUR_MS)) }),
      },
      {
        label: t('hide.oneDay'),
        icon: 'hourglass',
        hint: t('hide.endsTomorrow', { time: clockText(new Date(now + 24 * HOUR_MS)) }),
      },
      { label: t('hide.untilShown'), icon: 'infinity', hint: t('hide.untilShownHint') },
    ],
  });
  if (index === null) return undefined;
  const duration = DURATIONS[index];
  return duration === null ? null : new Date(Date.now() + duration).toISOString();
}
