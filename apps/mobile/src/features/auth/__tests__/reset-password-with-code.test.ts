import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockVerifyOtp = jest.fn<(args: unknown) => Promise<{ error: unknown }>>();
const mockUpdateUser = jest.fn<(args: unknown) => Promise<{ error: unknown }>>();

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      verifyOtp: (args: unknown) => mockVerifyOtp(args),
      updateUser: (args: unknown) => mockUpdateUser(args),
    },
  },
}));

import { resetPasswordWithCode } from '@/features/auth/api';

describe('resetPasswordWithCode', () => {
  beforeEach(() => {
    mockVerifyOtp.mockReset();
    mockUpdateUser.mockReset();
  });

  it('checks the code, then saves the password', async () => {
    mockVerifyOtp.mockResolvedValue({ error: null });
    mockUpdateUser.mockResolvedValue({ error: null });
    await expect(resetPasswordWithCode('kim@example.com', '12345678', 'hemligt123')).resolves.toBe(
      true,
    );
    expect(mockVerifyOtp).toHaveBeenCalledWith({
      email: 'kim@example.com',
      token: '12345678',
      type: 'recovery',
    });
    expect(mockUpdateUser).toHaveBeenCalledWith({ password: 'hemligt123' });
  });

  it('names a wrong code and saves nothing', async () => {
    mockVerifyOtp.mockResolvedValue({ error: { code: 'otp_expired', message: '' } });
    await expect(resetPasswordWithCode('kim@example.com', '000000', 'hemligt123')).rejects.toThrow(
      /Koden stämmer inte/,
    );
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });

  it('counts the same password as saved', async () => {
    mockVerifyOtp.mockResolvedValue({ error: null });
    mockUpdateUser.mockResolvedValue({ error: { code: 'same_password', message: '' } });
    await expect(resetPasswordWithCode('kim@example.com', '123456', 'testtest')).resolves.toBe(
      true,
    );
  });

  it('returns false when the password could not be saved', async () => {
    mockVerifyOtp.mockResolvedValue({ error: null });
    mockUpdateUser.mockResolvedValue({ error: { code: 'weak_password', message: '' } });
    await expect(resetPasswordWithCode('kim@example.com', '123456', 'hemligt123')).resolves.toBe(
      false,
    );
  });
});
