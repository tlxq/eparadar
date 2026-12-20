import { describe, expect, it } from '@jest/globals';

import { carName } from '@/features/cars/car-name';

describe('carName', () => {
  it('prefers the nickname', () => {
    expect(carName({ nickname: 'Tegelstenen', make: 'Volvo', model: '240' })).toBe('Tegelstenen');
  });

  it('joins what is filled in', () => {
    expect(carName({ nickname: null, make: 'Volvo', model: null })).toBe('Volvo');
    expect(carName({ nickname: null, make: 'Volvo', model: '240' })).toBe('Volvo 240');
  });

  it('falls back to Bil when nothing is filled in', () => {
    expect(carName({ nickname: null, make: null, model: null })).toBe('Bil');
  });
});
