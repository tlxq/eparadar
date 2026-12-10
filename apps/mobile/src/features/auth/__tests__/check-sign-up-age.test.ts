import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockInvoke =
  jest.fn<(name: string, options: unknown) => Promise<{ data: unknown; error: unknown }>>();

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {},
    functions: { invoke: (...args: [string, unknown]) => mockInvoke(...args) },
  },
}));

import { checkSignUpAge } from '@/features/auth/api';
import { getErrorMessage } from '@/lib/errors';

describe('checkSignUpAge', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
  });

  it('answers whether the date is allowed', async () => {
    mockInvoke.mockResolvedValue({ data: { allowed: true }, error: null });
    await expect(checkSignUpAge('a@example.com', '2000-01-01')).resolves.toBe(true);
  });

  it('shows the Swedish rate limit message when the function refuses with 429', async () => {
    mockInvoke.mockResolvedValue({
      data: null,
      error: Object.assign(new Error('Edge Function returned a non-2xx status code'), {
        context: { status: 429 },
      }),
    });
    const err = await checkSignUpAge('a@example.com', '2000-01-01').catch((e: unknown) => e);
    expect(getErrorMessage(err)).toBe('För många försök. Vänta en stund och testa igen.');
  });

  it('passes other errors on', async () => {
    const failure = Object.assign(new Error('boom'), { context: { status: 500 } });
    mockInvoke.mockResolvedValue({ data: null, error: failure });
    await expect(checkSignUpAge('a@example.com', '2000-01-01')).rejects.toBe(failure);
  });
});
