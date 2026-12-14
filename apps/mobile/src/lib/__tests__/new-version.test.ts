import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const reload = jest.fn();
const store = new Map<string, string>();

function load(os = 'web') {
  (globalThis as { window?: unknown }).window = {
    location: { reload },
    sessionStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    },
  };
  let mod: typeof import('@/lib/new-version') | undefined;
  jest.isolateModules(() => {
    const { Platform } = require('react-native');
    Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
    mod = require('@/lib/new-version');
  });
  return mod!.reloadForNewVersion;
}

function missingChunk() {
  const error = new Error('Loading module /_expo/static/js/web/settings-old.js failed.');
  error.name = 'AsyncRequireError';
  return error;
}

describe('reloadForNewVersion', () => {
  beforeEach(() => {
    reload.mockClear();
    store.clear();
  });

  it('reloads the page when a screen file from an older deploy is gone', () => {
    expect(load()(missingChunk())).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads only once when the file is still missing after the reload', () => {
    const reloadForNewVersion = load();
    reloadForNewVersion(missingChunk());
    expect(reloadForNewVersion(missingChunk())).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('leaves other crashes to the crash screen', () => {
    expect(load()(new Error('boom'))).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it('does nothing in the app', () => {
    expect(load('android')(missingChunk())).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
