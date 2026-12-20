import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { readAppEnv } from '@/lib/app-env';

describe('readAppEnv', () => {
  it('keeps local', () => {
    expect(readAppEnv('local')).toBe('local');
  });

  it('treats a missing or unknown value as production', () => {
    expect(readAppEnv(undefined)).toBe('production');
    expect(readAppEnv('')).toBe('production');
    expect(readAppEnv('prod')).toBe('production');
    expect(readAppEnv('staging')).toBe('production');
    expect(readAppEnv('production')).toBe('production');
  });
});

describe('picture run clock', () => {
  const saved = process.env.EXPO_PUBLIC_PICTURE_NOW;

  function load(value: string | undefined) {
    if (value === undefined) delete process.env.EXPO_PUBLIC_PICTURE_NOW;
    else process.env.EXPO_PUBLIC_PICTURE_NOW = value;
    jest.resetModules();
    return {
      env: require('@/lib/app-env') as typeof import('@/lib/app-env'),
      time: require('@/lib/time') as typeof import('@/lib/time'),
    };
  }

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(1_000);
  });

  afterEach(() => {
    jest.useRealTimers();
    if (saved === undefined) delete process.env.EXPO_PUBLIC_PICTURE_NOW;
    else process.env.EXPO_PUBLIC_PICTURE_NOW = saved;
  });

  it('is off when unset, empty or not a number', () => {
    for (const value of [undefined, '', 'soon']) {
      const { env } = load(value);
      expect(env.PICTURE_NOW).toBeNull();
      expect(env.PICTURE_RUN).toBe(false);
      expect(env.IMAGE_FADE_MS).toBeUndefined();
    }
  });

  it('reads a valid timestamp and turns the picture run on', () => {
    const { env } = load('1760000000000');
    expect(env.PICTURE_NOW).toBe(1760000000000);
    expect(env.PICTURE_RUN).toBe(true);
    expect(env.IMAGE_FADE_MS).toBe(0);
  });

  it('displayNow is the real clock when unset', () => {
    expect(load(undefined).time.displayNow()).toBe(1_000);
  });

  it('displayNow is the held time when set', () => {
    expect(load('1760000000000').time.displayNow()).toBe(1760000000000);
  });
});
