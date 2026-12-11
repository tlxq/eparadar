import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockSignIn = jest.fn<(args: unknown) => Promise<{ error: unknown }>>();
const mockUpdateUser = jest.fn<(args: unknown) => Promise<{ error: unknown }>>();
const mockVerifyOtp = jest.fn<(args: unknown) => Promise<{ error: unknown }>>();
const mockResend = jest.fn<(args: unknown) => Promise<{ error: unknown }>>();

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: (args: unknown) => mockSignIn(args),
      updateUser: (args: unknown) => mockUpdateUser(args),
      verifyOtp: (args: unknown) => mockVerifyOtp(args),
      resend: (args: unknown) => mockResend(args),
    },
  },
}));

import {
  changePassword,
  resendEmailChange,
  sendEmailChange,
  verifyEmailChange,
  WrongPasswordError,
} from '@/features/auth/api';

describe('account changes', () => {
  beforeEach(() => {
    mockSignIn.mockReset().mockResolvedValue({ error: null });
    mockUpdateUser.mockReset().mockResolvedValue({ error: null });
    mockVerifyOtp.mockReset().mockResolvedValue({ error: null });
    mockResend.mockReset().mockResolvedValue({ error: null });
  });

  it('checks the current password, then saves the new one', async () => {
    await changePassword('kim@example.com', 'gammalt12', 'hemligt123');
    expect(mockSignIn).toHaveBeenCalledWith({ email: 'kim@example.com', password: 'gammalt12' });
    expect(mockUpdateUser).toHaveBeenCalledWith({ password: 'hemligt123' });
  });

  it('names a wrong current password and changes nothing', async () => {
    mockSignIn.mockResolvedValue({ error: { code: 'invalid_credentials', message: '' } });
    await expect(changePassword('kim@example.com', 'fel', 'hemligt123')).rejects.toBeInstanceOf(
      WrongPasswordError,
    );
    await expect(sendEmailChange('kim@example.com', 'fel', 'ny@example.com')).rejects.toThrow(
      'Fel lösenord. Testa igen.',
    );
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });

  it('sends a code to the new e-mail after the password check', async () => {
    await sendEmailChange('kim@example.com', 'hemligt123', 'ny@example.com');
    expect(mockUpdateUser).toHaveBeenCalledWith({ email: 'ny@example.com' });
  });

  it('resends the code to the new e-mail', async () => {
    await resendEmailChange('ny@example.com');
    expect(mockResend).toHaveBeenCalledWith({ type: 'email_change', email: 'ny@example.com' });
  });

  it('confirms the change with the code and names a wrong one', async () => {
    await verifyEmailChange('ny@example.com', '12345678');
    expect(mockVerifyOtp).toHaveBeenCalledWith({
      email: 'ny@example.com',
      token: '12345678',
      type: 'email_change',
    });
    mockVerifyOtp.mockResolvedValue({ error: { code: 'otp_expired', message: '' } });
    await expect(verifyEmailChange('ny@example.com', '00000000')).rejects.toThrow(
      /Koden stämmer inte/,
    );
  });
});
