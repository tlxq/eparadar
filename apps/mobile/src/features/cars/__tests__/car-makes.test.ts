import { describe, expect, it } from '@jest/globals';

import { carYears, suggestMakes } from '@/features/cars/car-makes';

describe('suggestMakes', () => {
  it('suggests nothing for an empty field', () => {
    expect(suggestMakes('  ')).toEqual([]);
  });

  it('puts makes that start with the text first, ignoring case', () => {
    expect(suggestMakes('vo')).toEqual(['Volkswagen', 'Volvo']);
    expect(suggestMakes('volv')).toEqual(['Volvo']);
  });

  it('also finds a make by the middle of its name', () => {
    expect(suggestMakes('benz')).toEqual(['Mercedes-Benz']);
  });

  it('stops suggesting once the make is typed in full', () => {
    expect(suggestMakes('volvo')).toEqual([]);
  });

  it('returns no more than four', () => {
    expect(suggestMakes('o').length).toBeLessThanOrEqual(4);
  });
});

describe('carYears', () => {
  it('runs from next year down to 1950', () => {
    const years = carYears(new Date('2026-12-13'));
    expect(years[0]).toBe(2027);
    expect(years[years.length - 1]).toBe(1950);
  });
});
