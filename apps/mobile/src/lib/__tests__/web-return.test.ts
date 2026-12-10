import { describe, expect, it, jest } from '@jest/globals';

function load(path: string) {
  (globalThis as { window?: unknown }).window = { location: { pathname: path } };
  let mod: typeof import('@/lib/web-return') | undefined;
  jest.isolateModules(() => {
    const { Platform } = require('react-native');
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    mod = require('@/lib/web-return');
  });
  return mod!;
}

describe('web return', () => {
  it('returns once to the delete page opened before sign-in', () => {
    const webReturn = load('/delete-account');
    expect(webReturn.takeWebReturn()).toBe('/delete-account');
    expect(webReturn.takeWebReturn()).toBeNull();
  });

  it('ignores other pages', () => {
    expect(load('/settings').takeWebReturn()).toBeNull();
  });

  it('forgets the page when the visitor was already signed in', () => {
    const webReturn = load('/delete-account');
    webReturn.clearWebReturn();
    expect(webReturn.takeWebReturn()).toBeNull();
  });
});
