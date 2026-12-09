import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockSupabase = {
  auth: {
    signInWithPassword: jest.fn(async (_args: unknown) => ({ error: null })),
    signOut: jest.fn(async (_args?: unknown) => ({ error: null })),
  },
  functions: {
    invoke: jest.fn(async (_name: string, _opts: unknown): Promise<{ error: unknown }> => ({
      error: null,
    })),
  },
};

jest.mock('@/lib/supabase', () => ({
  supabase: {
    get auth() {
      return mockSupabase.auth;
    },
    get functions() {
      return mockSupabase.functions;
    },
  },
}));
jest.mock('@/lib/captcha', () => ({ requestCaptchaToken: async () => 'tok-2' }));

import { deleteAccount, signIn } from '@/features/auth/api';
import { getErrorMessage } from '@/lib/errors';
import { Captcha } from '@/constants/strings';

describe('signIn and deleteAccount carry the captcha token', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('signIn passes the token', async () => {
    await signIn('a@example.com', 'pw');
    expect(mockSupabase.auth.signInWithPassword.mock.calls[0]?.[0]).toMatchObject({
      options: { captchaToken: 'tok-2' },
    });
  });

  it('deleteAccount sends the token to the function', async () => {
    await deleteAccount('pw');
    expect(mockSupabase.functions.invoke.mock.calls[0]).toEqual([
      'delete-account',
      { body: { password: 'pw', captchaToken: 'tok-2' } },
    ]);
  });

  it('deleteAccount surfaces captcha_failed with the shared text', async () => {
    mockSupabase.functions.invoke.mockResolvedValueOnce({
      error: {
        context: {
          json: async () => ({ error: Captcha.failed, code: 'captcha_failed' }),
        },
      },
    });
    const err = await deleteAccount('pw').catch((e: unknown) => e);
    expect((err as { code?: string }).code).toBe('captcha_failed');
    expect(getErrorMessage(err)).toBe(Captcha.failed);
  });
});
