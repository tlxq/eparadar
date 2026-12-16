import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';

const mockAccess = jest.fn<() => Promise<string | null>>();
const mockRange =
  jest.fn<() => Promise<{ lowerBound: number | null; upperBound: number | null }>>();

jest.mock('expo-age-range', () => ({
  requestAgeSignalsAccessAsync: () => mockAccess(),
  requestAgeRangeAsync: () => mockRange(),
}));

import { ANDROID_AGE_SIGNAL_TIMEOUT_MS, phoneSaysTooYoung } from '../age-signal';

function on(os: 'android' | 'ios' | 'web') {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

describe('phoneSaysTooYoung', () => {
  beforeEach(() => {
    mockAccess.mockReset();
    mockRange.mockReset();
  });

  it('is true on Android when the user shares and is under the age', async () => {
    on('android');
    mockAccess.mockResolvedValue('SHARED');
    mockRange.mockResolvedValue({ lowerBound: 13, upperBound: 14 });
    await expect(phoneSaysTooYoung()).resolves.toBe(true);
  });

  it('is false on Android when the user does not share', async () => {
    on('android');
    mockAccess.mockResolvedValue('NOT_SHARED');
    mockRange.mockResolvedValue({ lowerBound: 13, upperBound: 14 });
    await expect(phoneSaysTooYoung()).resolves.toBe(false);
  });

  it('is true on iOS without asking for access first', async () => {
    on('ios');
    mockRange.mockResolvedValue({ lowerBound: null, upperBound: 14 });
    await expect(phoneSaysTooYoung()).resolves.toBe(true);
    expect(mockAccess).not.toHaveBeenCalled();
  });

  it('is false when the user is old enough or the request fails', async () => {
    on('ios');
    mockRange.mockResolvedValue({ lowerBound: 15, upperBound: null });
    await expect(phoneSaysTooYoung()).resolves.toBe(false);
    mockRange.mockRejectedValue(new Error('no'));
    await expect(phoneSaysTooYoung()).resolves.toBe(false);
  });

  it('is false on Android when Play never answers', async () => {
    jest.useFakeTimers();
    try {
      on('android');
      mockAccess.mockReturnValue(new Promise(() => {}));
      const answer = phoneSaysTooYoung();
      jest.advanceTimersByTime(ANDROID_AGE_SIGNAL_TIMEOUT_MS);
      await expect(answer).resolves.toBe(false);
    } finally {
      jest.useRealTimers();
    }
  });

  it('is false on the web', async () => {
    on('web');
    await expect(phoneSaysTooYoung()).resolves.toBe(false);
  });
});
