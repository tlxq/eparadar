import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockInvoke =
  jest.fn<(name: string, options: unknown) => Promise<{ data: unknown; error: unknown }>>();

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {},
    functions: { invoke: (...args: [string, unknown]) => mockInvoke(...args) },
  },
}));

import { AgeCheckError, checkSignUpAge } from '@/features/auth/api';
import { getErrorMessage } from '@/lib/errors';

describe('checkSignUpAge', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
  });

  it('answers whether the date is allowed', async () => {
    mockInvoke.mockResolvedValue({ data: { allowed: true }, error: null });
    await expect(checkSignUpAge('a@example.com', '2000-01-01')).resolves.toBe(true);
  });

  it.each([
    ['rate_limited', 429, 'För många försök. Vänta en stund och testa igen.'],
    ['invalid_email', 400, 'Den e-postadressen fungerar inte. Kolla den och testa igen.'],
    ['invalid_birth_date', 400, 'Det födelsedatumet fungerar inte. Välj det igen.'],
    ['check_failed', 502, 'Kunde inte kontrollera åldern just nu. Testa igen om en stund.'],
  ])('maps the function error %s to its own text', async (code, status, text) => {
    mockInvoke.mockResolvedValue({
      data: null,
      error: Object.assign(new Error('Edge Function returned a non-2xx status code'), {
        context: { status, json: async () => ({ error: code }) },
      }),
    });
    const err = await checkSignUpAge('a@example.com', '2000-01-01').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AgeCheckError);
    expect(getErrorMessage(err)).toBe(text);
    expect((err as AgeCheckError).reason).toBe(code);
  });

  it('passes other errors on', async () => {
    const failure = Object.assign(new Error('boom'), {
      context: { status: 500, json: async () => ({}) },
    });
    mockInvoke.mockResolvedValue({ data: null, error: failure });
    await expect(checkSignUpAge('a@example.com', '2000-01-01')).rejects.toBe(failure);
  });
});
