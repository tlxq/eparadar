import { describe, expect, it } from '@jest/globals';

import { readAppEnv } from '@/lib/app-env';

describe('readAppEnv', () => {
  it('keeps local and staging', () => {
    expect(readAppEnv('local')).toBe('local');
    expect(readAppEnv('staging')).toBe('staging');
  });

  it('treats a missing or unknown value as production', () => {
    expect(readAppEnv(undefined)).toBe('production');
    expect(readAppEnv('')).toBe('production');
    expect(readAppEnv('prod')).toBe('production');
    expect(readAppEnv('production')).toBe('production');
  });
});
