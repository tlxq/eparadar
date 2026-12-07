import { describe, expect, it } from '@jest/globals';

import { birthDateError, formatBirthDateInput } from '@/lib/age';

const now = new Date(2026, 9, 12, 12);

describe('formatBirthDateInput', () => {
  it('adds dashes as digits are typed', () => {
    expect(formatBirthDateInput('2')).toBe('2');
    expect(formatBirthDateInput('20091')).toBe('2009-1');
    expect(formatBirthDateInput('200906')).toBe('2009-06');
    expect(formatBirthDateInput('2009061')).toBe('2009-06-1');
    expect(formatBirthDateInput('20090615')).toBe('2009-06-15');
  });

  it('drops letters and extra digits', () => {
    expect(formatBirthDateInput('2009-06-15x99')).toBe('2009-06-15');
    expect(formatBirthDateInput('ab')).toBe('');
  });
});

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
