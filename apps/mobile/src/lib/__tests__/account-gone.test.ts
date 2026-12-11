import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { signOutWhenAccountGone } from '@/lib/account-gone';
import { useToastStore } from '@/store/toast';

const failure = (status: number, error_code: string) =>
  new Response(JSON.stringify({ error_code }), { status });

describe('signOutWhenAccountGone', () => {
  const signOutLocal = jest.fn<() => Promise<unknown>>();
  const hasSession = jest.fn<() => Promise<boolean>>();

  beforeEach(() => {
    signOutLocal.mockReset().mockResolvedValue(undefined);
    hasSession.mockReset().mockResolvedValue(true);
    useToastStore.getState().dismiss();
  });

  it.each(['user_not_found', 'session_not_found'])('signs out locally on %s', async (code) => {
    await signOutWhenAccountGone(failure(403, code), { hasSession, signOutLocal });
    expect(signOutLocal).toHaveBeenCalledTimes(1);
    expect(useToastStore.getState().toast?.message).toBe(
      'Ditt konto finns inte längre. Du har loggats ut.',
    );
  });

  it('ignores other errors', async () => {
    await signOutWhenAccountGone(failure(400, 'invalid_credentials'), { hasSession, signOutLocal });
    expect(signOutLocal).not.toHaveBeenCalled();
  });

  it('stays quiet when nobody is signed in', async () => {
    hasSession.mockResolvedValue(false);
    await signOutWhenAccountGone(failure(403, 'user_not_found'), { hasSession, signOutLocal });
    expect(signOutLocal).not.toHaveBeenCalled();
    expect(useToastStore.getState().toast).toBeNull();
  });
});
