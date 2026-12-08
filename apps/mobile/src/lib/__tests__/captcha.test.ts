import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

function load(siteKey: string | undefined, os = 'ios') {
  jest.resetModules();
  if (siteKey === undefined) delete process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY;
  else process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY = siteKey;
  jest.doMock('react-native', () => ({ Platform: { OS: os } }));
  return require('@/lib/captcha') as typeof import('@/lib/captcha');
}

describe('requestCaptchaToken', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
    delete process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY;
  });

  it('returns no token when there is no site key', async () => {
    const captcha = load(undefined);
    await expect(captcha.requestCaptchaToken()).resolves.toBeUndefined();
    expect(captcha.useCaptchaStore.getState().requestId).toBeNull();
  });

  it('returns no token on the web build', async () => {
    const captcha = load('key', 'web');
    await expect(captcha.requestCaptchaToken()).resolves.toBeUndefined();
  });

  it('resolves with the solved token and closes the request', async () => {
    const captcha = load('key');
    const pending = captcha.requestCaptchaToken();
    await Promise.resolve();
    const id = captcha.useCaptchaStore.getState().requestId as number;
    expect(id).not.toBeNull();
    captcha.solveCaptcha(id, 'tok');
    await expect(pending).resolves.toBe('tok');
    expect(captcha.useCaptchaStore.getState().requestId).toBeNull();
  });

  it('rejects in Swedish when the widget fails', async () => {
    const captcha = load('key');
    const pending = captcha.requestCaptchaToken();
    await Promise.resolve();
    captcha.failCaptcha(captcha.useCaptchaStore.getState().requestId as number);
    await expect(pending).rejects.toThrow(
      'Kunde inte bekräfta att du är en människa. Försök igen.',
    );
  });

  it('rejects with a cancel that callers can tell apart when the user cancels', async () => {
    const captcha = load('key');
    const caught = captcha.requestCaptchaToken().catch((error: unknown) => error);
    await Promise.resolve();
    captcha.cancelCaptcha(captcha.useCaptchaStore.getState().requestId as number);
    const error = await caught;
    expect(captcha.isCaptchaCancelled(error)).toBe(true);
    expect(captcha.useCaptchaStore.getState().requestId).toBeNull();
  });

  it('does not treat a failure as a cancel', async () => {
    const captcha = load('key');
    const caught = captcha.requestCaptchaToken().catch((error: unknown) => error);
    await Promise.resolve();
    captcha.failCaptcha(captcha.useCaptchaStore.getState().requestId as number);
    expect(captcha.isCaptchaCancelled(await caught)).toBe(false);
  });

  it('rejects when no token arrives in time', async () => {
    const captcha = load('key');
    const caught = captcha.requestCaptchaToken().catch((error: Error) => error.message);
    await Promise.resolve();
    jest.advanceTimersByTime(60_000);
    await expect(caught).resolves.toBe('Kunde inte bekräfta att du är en människa. Försök igen.');
  });

  it('serves requests one at a time', async () => {
    const captcha = load('key');
    const first = captcha.requestCaptchaToken();
    const second = captcha.requestCaptchaToken();
    await Promise.resolve();
    const firstId = captcha.useCaptchaStore.getState().requestId as number;
    captcha.solveCaptcha(firstId, 'one');
    await expect(first).resolves.toBe('one');
    await Promise.resolve();
    await Promise.resolve();
    const secondId = captcha.useCaptchaStore.getState().requestId as number;
    expect(secondId).not.toBe(firstId);
    captcha.solveCaptcha(secondId, 'two');
    await expect(second).resolves.toBe('two');
  });

  it('only shows the widget for the open request', async () => {
    const captcha = load('key');
    const pending = captcha.requestCaptchaToken();
    await Promise.resolve();
    const id = captcha.useCaptchaStore.getState().requestId as number;
    captcha.showCaptcha(id + 1, true);
    expect(captcha.useCaptchaStore.getState().interactive).toBe(false);
    captcha.showCaptcha(id, true);
    expect(captcha.useCaptchaStore.getState().interactive).toBe(true);
    captcha.solveCaptcha(id, 'tok');
    await pending;
  });
});
