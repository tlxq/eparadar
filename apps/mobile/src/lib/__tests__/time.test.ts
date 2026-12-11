import { describe, expect, it } from '@jest/globals';

import {
  AGO_STEPS,
  clockText,
  dayMonthText,
  daysBetween,
  DAY_MS,
  formatChatTimestamp,
  formatDayDivider,
  formatDisappearsAt,
  formatPostAge,
  HOUR_MS,
  MINUTE_MS,
  nowMs,
  pad2,
  startOfDay,
  timeAgo,
  weekdayText,
} from '@/lib/time';

describe('time', () => {
  it('pads to two digits', () => {
    expect(pad2(5)).toBe('05');
    expect(pad2(12)).toBe('12');
  });

  it('formats HH:MM', () => {
    expect(clockText(new Date(2026, 10, 12, 7, 3))).toBe('07:03');
    expect(clockText(new Date(2026, 10, 12, 23, 59))).toBe('23:59');
  });

  it('finds the start of the day', () => {
    const start = startOfDay(new Date(2026, 10, 12, 15, 30, 10));
    expect(start.getHours()).toBe(0);
    expect(start.getMinutes()).toBe(0);
    expect(start.getDate()).toBe(12);
  });

  it('counts calendar days', () => {
    const now = new Date(2026, 10, 12, 1, 0);
    expect(daysBetween(new Date(2026, 10, 11, 23, 0), now)).toBe(1);
    expect(daysBetween(new Date(2026, 10, 12, 0, 5), now)).toBe(0);
  });
});

const now = new Date(2026, 9, 8, 15, 0);

function at(daysAgo: number, hours: number, minutes = 0) {
  const date = new Date(now);
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

describe('formatPostAge', () => {
  it('shows minutes and hours within today', () => {
    expect(formatPostAge(at(0, 14, 59), now)).toBe('1 min');
    expect(formatPostAge(at(0, 12, 30), now)).toBe('2 h');
  });

  it('shows nu for brand new posts', () => {
    expect(formatPostAge(now.toISOString(), now)).toBe('nu');
  });

  it('uses igår, weekday, then date', () => {
    expect(formatPostAge(at(1, 9), now)).toBe('i går');
    expect(formatPostAge(at(3, 9), now)).toBe('mån');
    expect(formatPostAge(at(10, 9), now)).toBe('28 sep');
    expect(formatPostAge(new Date(2025, 0, 2).toISOString(), now)).toBe('2 jan 2025');
  });
});

describe('formatChatTimestamp', () => {
  it('shows clock time today and weekday this week', () => {
    expect(formatChatTimestamp(at(0, 9, 5), now)).toBe('09:05');
    expect(formatChatTimestamp(at(1, 9), now)).toBe('i går');
    expect(formatChatTimestamp(at(2, 9), now)).toBe('tis');
  });
});

describe('formatDayDivider', () => {
  it('labels today and yesterday', () => {
    expect(formatDayDivider(at(0, 13, 2), now)).toBe('I dag 13:02');
    expect(formatDayDivider(at(1, 8), now)).toBe('I går 08:00');
  });
});

describe('formatDisappearsAt', () => {
  it('shows the clock today, i morgon tomorrow, then the weekday', () => {
    expect(formatDisappearsAt(at(0, 23, 5), now)).toBe('Försvinner kl. 23:05');
    expect(formatDisappearsAt(at(-1, 8, 30), now)).toBe('Försvinner i morgon 08:30');
    expect(formatDisappearsAt(at(-3, 8, 30), now)).toBe('Försvinner sön 08:30');
  });
});

describe('weekdays', () => {
  it('spells Thursday tors everywhere', () => {
    const thursday = new Date(2026, 9, 8, 15, 0);
    expect(weekdayText(thursday)).toBe('tors');
    expect(dayMonthText(thursday)).toBe('tors 8/10');
  });
});

describe('timeAgo', () => {
  it('says nyss under a minute', () => {
    expect(timeAgo(30 * 1000)).toBe('nyss');
  });

  it('counts minutes, hours, days, weeks and months', () => {
    expect(timeAgo(18 * MINUTE_MS)).toBe('för 18 min sedan');
    expect(timeAgo(3 * HOUR_MS)).toBe('för 3 h sedan');
    expect(timeAgo(DAY_MS)).toBe('för 1 dag sedan');
    expect(timeAgo(3 * DAY_MS)).toBe('för 3 dagar sedan');
    expect(timeAgo(14 * DAY_MS)).toBe('för 2 veckor sedan');
    expect(timeAgo(40 * DAY_MS)).toBe('för 1 månad sedan');
    expect(timeAgo(90 * DAY_MS)).toBe('för 3 månader sedan');
  });

  it('ends with an open step', () => {
    expect(AGO_STEPS.at(-1)?.below).toBeNull();
  });
});

describe('nowMs', () => {
  it('is the clock outside a picture run', () => {
    const before = Date.now();
    expect(nowMs()).toBeGreaterThanOrEqual(before);
  });
});
