import { sentenceStart, t } from '@/i18n';

export const MINUTE_MS = 60 * 1000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

const WEEKDAYS = ['sön', 'mån', 'tis', 'ons', 'tors', 'fre', 'lör'];
const MONTHS = [
  'jan',
  'feb',
  'mars',
  'apr',
  'maj',
  'juni',
  'juli',
  'aug',
  'sep',
  'okt',
  'nov',
  'dec',
];

export const AGO_JUST_NOW = 'nyss';
export const AGO_STEPS: { below: number | null; unit: number; one: string; many: string }[] = [
  { below: HOUR_MS, unit: MINUTE_MS, one: 'min', many: 'min' },
  { below: DAY_MS, unit: HOUR_MS, one: 'tim', many: 'tim' },
  { below: 7 * DAY_MS, unit: DAY_MS, one: 'dag', many: 'dagar' },
  { below: 35 * DAY_MS, unit: 7 * DAY_MS, one: 'vecka', many: 'veckor' },
  { below: null, unit: 30 * DAY_MS, one: 'månad', many: 'månader' },
];

export function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function daysBetween(date: Date, now: Date): number {
  return Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / DAY_MS);
}

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function clockText(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function weekdayText(date: Date): string {
  return WEEKDAYS[date.getDay()];
}

export function dayMonthText(date: Date): string {
  return `${weekdayText(date)} ${date.getDate()}/${date.getMonth() + 1}`;
}

function shortDate(date: Date, now: Date) {
  const base = `${date.getDate()} ${MONTHS[date.getMonth()]}`;
  return date.getFullYear() === now.getFullYear() ? base : `${base} ${date.getFullYear()}`;
}

export function timeAgo(ms: number): string {
  if (ms < MINUTE_MS) return AGO_JUST_NOW;
  const step = AGO_STEPS.find((s) => s.below === null || ms < s.below)!;
  const count = Math.floor(ms / step.unit);
  return `${count} ${count === 1 ? step.one : step.many} sedan`;
}

export function timeAgoSince(iso: string, now = new Date()): string {
  return timeAgo(now.getTime() - new Date(iso).getTime());
}

export function formatPostAge(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const minutes = Math.floor((now.getTime() - date.getTime()) / MINUTE_MS);
  if (minutes < 1) return 'nu';
  if (minutes < 60) return `${minutes} min`;
  const days = daysBetween(date, now);
  if (days === 0) return `${Math.floor(minutes / 60)} tim`;
  if (days === 1) return t('days.yesterday');
  if (days < 7) return weekdayText(date);
  return shortDate(date, now);
}

export function formatChatTimestamp(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const days = daysBetween(date, now);
  if (days === 0) return clockText(date);
  if (days === 1) return t('days.yesterday');
  if (days < 7) return weekdayText(date);
  return shortDate(date, now);
}

export function formatDayDivider(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const days = daysBetween(date, now);
  const time = clockText(date);
  if (days === 0) return `${sentenceStart(t('days.today'))} ${time}`;
  if (days === 1) return `${sentenceStart(t('days.yesterday'))} ${time}`;
  if (days < 7) return `${weekdayText(date)} ${time}`;
  return `${shortDate(date, now)} ${time}`;
}

export function formatDisappearsAt(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const time = clockText(date);
  const days = daysBetween(now, date);
  if (days <= 0) return `Försvinner kl. ${time}`;
  if (days === 1) return `Försvinner ${t('days.tomorrow')} ${time}`;
  return `Försvinner ${weekdayText(date)} ${time}`;
}
