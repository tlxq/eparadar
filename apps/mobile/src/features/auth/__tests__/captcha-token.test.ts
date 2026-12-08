import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockAuth = {
  signUp: jest.fn(async (_args: unknown) => ({ data: { session: null }, error: null })),
  resend: jest.fn(async (_args: unknown) => ({ error: null })),
  resetPasswordForEmail: jest.fn(async (_email: string, _opts: unknown) => ({ error: null })),
};

jest.mock('@/lib/supabase', () => ({
  supabase: {
    get auth() {
      return mockAuth;
    },
  },
}));
jest.mock('expo-linking', () => ({ createURL: (path: string) => 'eparadar:/' + path }));
jest.mock('@/lib/captcha', () => ({ requestCaptchaToken: async () => 'tok-1' }));

import { resendConfirmation, sendPasswordReset, signUpWithProfile } from '@/features/auth/api';

describe('auth calls carry the captcha token', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sign-up', async () => {
    await signUpWithProfile({
      email: 'a@example.com',
      password: 'pw',
      username: 'u',
      displayName: 'U',
      birthDate: '2000-01-01',
    });
    expect(mockAuth.signUp.mock.calls[0]?.[0]).toMatchObject({
      options: { captchaToken: 'tok-1' },
    });
  });

  it('resend confirmation', async () => {
    await resendConfirmation('a@example.com');
    expect(mockAuth.resend.mock.calls[0]?.[0]).toMatchObject({
      options: { captchaToken: 'tok-1' },
    });
  });

  it('password reset', async () => {
    await sendPasswordReset('a@example.com');
    expect(mockAuth.resetPasswordForEmail.mock.calls[0]?.[1]).toMatchObject({
      captchaToken: 'tok-1',
    });
  });
});
