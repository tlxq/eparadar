import { describe, expect, it, jest } from '@jest/globals';

function load(path: string, os = 'web') {
  (globalThis as { window?: unknown }).window = { location: { pathname: path } };
  let mod: typeof import('@/lib/web-return') | undefined;
  jest.isolateModules(() => {
    const { Platform } = require('react-native');
    Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
    mod = require('@/lib/web-return');
  });
  return mod!;
}

describe('web return', () => {
  it('returns once to the delete page opened before sign-in', () => {
    const webReturn = load('/delete-account');
    expect(webReturn.signedInHome()).toBe('/delete-account');
    expect(webReturn.signedInHome()).toBe('/profile');
  });

  it('returns once to the polare link opened before sign-in', () => {
    const webReturn = load('/u/Alex.b');
    expect(webReturn.signedInHome()).toBe('/u/Alex.b');
    expect(webReturn.signedInHome()).toBe('/profile');
  });

  it('does not return to a link that is not a username', () => {
    expect(load('/u/a').signedInHome()).toBe('/profile');
    expect(load('/u/alex/..%2Fsettings').signedInHome()).toBe('/profile');
  });

  it('ignores other pages', () => {
    expect(load('/settings').signedInHome()).toBe('/profile');
  });

  it('forgets the page when the visitor was already signed in', () => {
    const webReturn = load('/delete-account');
    webReturn.clearWebReturn();
    expect(webReturn.signedInHome()).toBe('/profile');
  });

  it('opens on Karta in the app', () => {
    expect(load('/start', 'ios').signedInHome()).toBe('/karta');
  });
});
