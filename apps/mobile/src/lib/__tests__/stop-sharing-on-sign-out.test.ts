import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { stopSharingWhenSignedOut } from '@/lib/stop-sharing-on-sign-out';

const mockStop = jest.fn();
jest.mock('@/lib/location-task', () => ({
  stopLocationSharingQuietly: () => mockStop(),
}));

function fakeAuth() {
  let callback: (event: string, session: unknown) => void = () => {};
  const unsubscribe = jest.fn();
  return {
    auth: {
      onAuthStateChange: (cb: typeof callback) => {
        callback = cb;
        return { data: { subscription: { unsubscribe } } };
      },
    },
    emit: (event: string, session: unknown) => callback(event, session),
    unsubscribe,
  };
}

describe('stopSharingWhenSignedOut', () => {
  beforeEach(() => {
    mockStop.mockClear();
  });

  it('stops background location when the session ends, however it ended', () => {
    const { auth, emit } = fakeAuth();
    stopSharingWhenSignedOut(auth as never);
    emit('SIGNED_OUT', null);
    expect(mockStop).toHaveBeenCalledTimes(1);
  });

  it('stops it when the app opens with no session', () => {
    const { auth, emit } = fakeAuth();
    stopSharingWhenSignedOut(auth as never);
    emit('INITIAL_SESSION', null);
    expect(mockStop).toHaveBeenCalledTimes(1);
  });

  it('leaves it running while signed in', () => {
    const { auth, emit } = fakeAuth();
    stopSharingWhenSignedOut(auth as never);
    emit('TOKEN_REFRESHED', { user: { id: 'u' } });
    expect(mockStop).not.toHaveBeenCalled();
  });

  it('stops it when another user signs in over the old session', () => {
    const { auth, emit } = fakeAuth();
    stopSharingWhenSignedOut(auth as never);
    emit('SIGNED_IN', { user: { id: 'a' } });
    emit('SIGNED_IN', { user: { id: 'b' } });
    expect(mockStop).toHaveBeenCalledTimes(1);
  });

  it('leaves it running when the same user signs in again', () => {
    const { auth, emit } = fakeAuth();
    stopSharingWhenSignedOut(auth as never);
    emit('INITIAL_SESSION', { user: { id: 'a' } });
    emit('SIGNED_IN', { user: { id: 'a' } });
    expect(mockStop).not.toHaveBeenCalled();
  });

  it('unsubscribes', () => {
    const { auth, unsubscribe } = fakeAuth();
    stopSharingWhenSignedOut(auth as never)();
    expect(unsubscribe).toHaveBeenCalled();
  });
});
