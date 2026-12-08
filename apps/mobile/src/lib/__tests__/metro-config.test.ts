import { afterEach, describe, expect, it, jest } from '@jest/globals';

const KEYS = ['APP_VARIANT', 'EXPO_PUBLIC_APP_ENV', 'EXPO_PUBLIC_TURNSTILE_SITE_KEY'] as const;

function load(env: Partial<Record<(typeof KEYS)[number], string>>) {
  for (const key of KEYS) delete process.env[key];
  Object.assign(process.env, env);
  jest.resetModules();
  return () => require('../../../metro.config');
}

const store = { APP_VARIANT: 'store', EXPO_PUBLIC_APP_ENV: 'production' };

describe('metro.config turnstile check', () => {
  afterEach(() => {
    for (const key of KEYS) delete process.env[key];
  });

  it('fails a store bundle without the site key', () => {
    expect(load(store)).toThrow('EXPO_PUBLIC_TURNSTILE_SITE_KEY');
  });

  it('fails a store bundle with a Cloudflare test key', () => {
    expect(load({ ...store, EXPO_PUBLIC_TURNSTILE_SITE_KEY: '1x00000000000000000000AA' })).toThrow(
      'EXPO_PUBLIC_TURNSTILE_SITE_KEY',
    );
  });

  it('passes a store bundle with the site key', () => {
    expect(load({ ...store, EXPO_PUBLIC_TURNSTILE_SITE_KEY: '0xkey' })).not.toThrow();
  });

  it('leaves dev and local bundles alone', () => {
    expect(load({ APP_VARIANT: 'dev', EXPO_PUBLIC_APP_ENV: 'production' })).not.toThrow();
    expect(load({ APP_VARIANT: 'store' })).not.toThrow();
  });
});
