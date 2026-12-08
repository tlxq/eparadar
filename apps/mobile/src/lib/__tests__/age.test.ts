import { describe, expect, it } from '@jest/globals';

import { ageOn, birthDateError, daysInMonth, toBirthDate } from '@/lib/age';

const now = new Date(2026, 9, 12, 12);

describe('birthDateError', () => {
  it('accepts a real date, whatever the age', () => {
    expect(birthDateError('2009-06-15', now)).toBeNull();
    expect(birthDateError('2020-01-01', now)).toBeNull();
    expect(birthDateError('2026-10-12', now)).toBeNull();
  });

  it('refuses an incomplete date', () => {
    expect(birthDateError('2009', now)).toMatch(/hela datumet/);
    expect(birthDateError('2009-6-5', now)).toMatch(/hela datumet/);
  });

  it('refuses a date that does not exist', () => {
    expect(birthDateError('2009-02-30', now)).toMatch(/inte rätt/);
    expect(birthDateError('2009-13-01', now)).toMatch(/inte rätt/);
    expect(birthDateError('1899-12-31', now)).toMatch(/inte rätt/);
  });

  it('refuses a date in the future', () => {
    expect(birthDateError('2026-10-13', now)).toMatch(/inte rätt/);
  });
});

describe('ageOn', () => {
  it('counts whole years, turning a year older on the birthday', () => {
    expect(ageOn('2011-10-12', now)).toBe(15);
    expect(ageOn('2011-10-13', now)).toBe(14);
    expect(ageOn('2011-09-30', now)).toBe(15);
    expect(ageOn('2011-11-01', now)).toBe(14);
  });
});

describe('toBirthDate', () => {
  it('pads month and day', () => {
    expect(toBirthDate({ year: 2009, month: 3, day: 4 })).toBe('2009-03-04');
  });
});

describe('daysInMonth', () => {
  it('knows leap years', () => {
    expect(daysInMonth(2008, 2)).toBe(29);
    expect(daysInMonth(2009, 2)).toBe(28);
    expect(daysInMonth(2009, 12)).toBe(31);
  });
});
