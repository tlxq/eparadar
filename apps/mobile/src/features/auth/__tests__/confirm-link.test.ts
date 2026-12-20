import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockVerifyOtp = jest.fn<(args: unknown) => Promise<{ error: unknown }>>();

jest.mock('@/lib/supabase', () => ({
  supabase: { auth: { verifyOtp: (args: unknown) => mockVerifyOtp(args) } },
}));

import { ConfirmLinkError, verifyConfirmLink } from '@/features/auth/api';

describe('verifyConfirmLink', () => {
  beforeEach(() => {
    mockVerifyOtp.mockReset();
  });

  it('verifies the token hash from the mail', async () => {
    mockVerifyOtp.mockResolvedValue({ error: null });
    await verifyConfirmLink('abc', 'email');
    expect(mockVerifyOtp).toHaveBeenCalledWith({ token_hash: 'abc', type: 'email' });
  });

  it('calls a missing token or an unknown type a dead link, without asking the server', async () => {
    await expect(verifyConfirmLink('', 'email')).rejects.toMatchObject({ reason: 'dead' });
    await expect(verifyConfirmLink('abc', 'recovery')).rejects.toMatchObject({ reason: 'dead' });
    expect(mockVerifyOtp).not.toHaveBeenCalled();
  });

  it('calls an expired or used token dead', async () => {
    mockVerifyOtp.mockResolvedValue({ error: { code: 'otp_expired', status: 403 } });
    await expect(verifyConfirmLink('abc', 'email')).rejects.toBeInstanceOf(ConfirmLinkError);
    await expect(verifyConfirmLink('abc', 'email')).rejects.toMatchObject({ reason: 'dead' });
  });

  it('lets a network or server error be retried', async () => {
    mockVerifyOtp.mockResolvedValue({ error: { status: 0, message: 'Failed to fetch' } });
    await expect(verifyConfirmLink('abc', 'email')).rejects.toMatchObject({ reason: 'failed' });
    mockVerifyOtp.mockResolvedValue({ error: { status: 503 } });
    await expect(verifyConfirmLink('abc', 'email')).rejects.toMatchObject({ reason: 'failed' });
  });
});
