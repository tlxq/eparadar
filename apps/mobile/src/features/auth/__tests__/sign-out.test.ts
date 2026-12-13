import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const calls: string[] = [];
const mockSignOut = jest.fn<() => Promise<{ error: unknown }>>();
const mockGetSession = jest.fn<() => Promise<{ data: { session: unknown } }>>();
const mockSetSharing = jest.fn<(userId: string, enabled: boolean) => Promise<void>>();

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
      signOut: () => mockSignOut(),
    },
  },
}));
jest.mock('@/lib/push-notifications', () => ({
  unregisterPushToken: () => Promise.resolve(),
}));
jest.mock('@/features/map/api', () => ({
  setLocationSharing: (userId: string, enabled: boolean) => mockSetSharing(userId, enabled),
}));

import { signOut } from '@/features/auth/api';

describe('signOut', () => {
  beforeEach(() => {
    calls.length = 0;
    mockGetSession.mockReset().mockResolvedValue({ data: { session: { user: { id: 'u1' } } } });
    mockSetSharing.mockReset().mockImplementation(async () => {
      calls.push('sharing-off');
    });
    mockSignOut.mockReset().mockImplementation(async () => {
      calls.push('sign-out');
      return { error: null };
    });
  });

  it('turns sharing off in the database before signing out', async () => {
    await signOut();
    expect(mockSetSharing).toHaveBeenCalledWith('u1', false);
    expect(calls).toEqual(['sharing-off', 'sign-out']);
  });

  it('still signs out when turning sharing off fails', async () => {
    mockSetSharing.mockRejectedValue(new Error('offline'));
    await signOut();
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  it('still signs out when the session cannot be read', async () => {
    mockGetSession.mockRejectedValue(new Error('storage'));
    await signOut();
    expect(mockSetSharing).not.toHaveBeenCalled();
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });
});
