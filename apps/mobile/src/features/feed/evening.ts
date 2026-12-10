const EVENING_START_HOUR = 18;
const EVENING_END_HOUR = 4;

export function isEvening(now: Date = new Date()): boolean {
  const hour = now.getHours();
  return hour >= EVENING_START_HOUR || hour < EVENING_END_HOUR;
}

export function isLive(expiresAt: string, now: Date = new Date()): boolean {
  return new Date(expiresAt).getTime() > now.getTime();
}

export function isTonight(startsAt: string, now: Date = new Date()): boolean {
  const start = new Date(startsAt).getTime();
  const windowStart = new Date(now);
  if (now.getHours() < EVENING_END_HOUR) windowStart.setDate(windowStart.getDate() - 1);
  windowStart.setHours(12, 0, 0, 0);
  const windowEnd = new Date(windowStart);
  windowEnd.setDate(windowEnd.getDate() + 1);
  windowEnd.setHours(6, 0, 0, 0);
  return start >= windowStart.getTime() && start < windowEnd.getTime();
}
