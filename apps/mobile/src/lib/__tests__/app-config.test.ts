import { afterEach, describe, expect, it, jest } from '@jest/globals';

const KEYS = [
  'APP_VARIANT',
  'EAS_BUILD',
  'EXPO_PUBLIC_APP_ENV',
  'EXPO_PUBLIC_TURNSTILE_SITE_KEY',
] as const;

function resolve(env: Partial<Record<(typeof KEYS)[number], string>>) {
  for (const key of KEYS) delete process.env[key];
  Object.assign(process.env, env);
  jest.resetModules();
  const factory = require('../../../app.config').default as (input: {
    config: Record<string, unknown>;
  }) => unknown;
  return () => factory({ config: { name: 'epaRadar' } });
}

describe('app.config turnstile check', () => {
  afterEach(() => {
    for (const key of KEYS) delete process.env[key];
  });

  it('fails an EAS store build without the site key', () => {
    expect(resolve({ APP_VARIANT: 'store', EAS_BUILD: 'true' })).toThrow(
      'EXPO_PUBLIC_TURNSTILE_SITE_KEY',
    );
  });

  it('fails a production update without the site key', () => {
    expect(resolve({ APP_VARIANT: 'store', EXPO_PUBLIC_APP_ENV: 'production' })).toThrow(
      'EXPO_PUBLIC_TURNSTILE_SITE_KEY',
    );
  });

  it('fails a production update with a Cloudflare test key', () => {
    expect(
      resolve({
        APP_VARIANT: 'store',
        EXPO_PUBLIC_APP_ENV: 'production',
        EXPO_PUBLIC_TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
      }),
    ).toThrow('EXPO_PUBLIC_TURNSTILE_SITE_KEY');
  });

  it('passes an EAS store build with the site key', () => {
    expect(
      resolve({ APP_VARIANT: 'store', EAS_BUILD: 'true', EXPO_PUBLIC_TURNSTILE_SITE_KEY: '0xkey' }),
    ).not.toThrow();
  });

  it('leaves dev builds and local runs alone', () => {
    expect(resolve({ APP_VARIANT: 'dev', EAS_BUILD: 'true' })).not.toThrow();
    expect(resolve({ APP_VARIANT: 'store' })).not.toThrow();
  });
});
