import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockInvoke =
  jest.fn<(name: string, options: unknown) => Promise<{ data: unknown; error: unknown }>>();

jest.mock('@/lib/supabase', () => ({
  supabase: {
    functions: { invoke: (name: string, options: unknown) => mockInvoke(name, options) },
  },
}));
jest.mock('@/lib/push-notifications', () => ({ unregisterPushToken: () => Promise.resolve() }));

import { forgetDemoLogin, reserveDemoAccount } from '@/features/auth/api';

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  };
}

const login = { email: 'demo-1@example.test', password: 'secret-1' };

describe('reserveDemoAccount', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: memoryStorage(),
      configurable: true,
    });
    Object.defineProperty(globalThis, 'sessionStorage', {
      value: memoryStorage(),
      configurable: true,
    });
    mockInvoke.mockReset().mockResolvedValue({ data: login, error: null });
  });

  it('gives a second tab the same account instead of making a new one', async () => {
    await expect(reserveDemoAccount('klass')).resolves.toEqual(login);
    Object.defineProperty(globalThis, 'sessionStorage', {
      value: memoryStorage(),
      configurable: true,
    });

    await expect(reserveDemoAccount('klass')).resolves.toEqual(login);
    expect(mockInvoke).toHaveBeenCalledTimes(1);
  });

  it('asks for a new account once the saved one is forgotten', async () => {
    await reserveDemoAccount('klass');
    forgetDemoLogin();

    await reserveDemoAccount('klass');
    expect(mockInvoke).toHaveBeenCalledTimes(2);
  });
});
