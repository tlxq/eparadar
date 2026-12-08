import { describe, expect, it, jest } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

jest.mock('expo-linking', () => ({ createURL: jest.fn() }));
jest.mock('@/lib/captcha', () => ({ requestCaptchaToken: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));

import { CODE_LENGTH } from '@/features/auth/api';

describe('CODE_LENGTH', () => {
  it('is the length Supabase Auth sends in the sign-up mail', () => {
    const config = readFileSync(join(__dirname, '../../../../../../supabase/config.toml'), 'utf8');
    const emailSection = config.split('[auth.email]')[1]?.split(/^\[/m)[0] ?? '';
    const match = emailSection.match(/^otp_length\s*=\s*(\d+)/m);
    expect(Number(match?.[1])).toBe(CODE_LENGTH);
  });
});
