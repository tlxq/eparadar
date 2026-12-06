import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { canSwitchTestUser, TEST_USERS } from '@/features/dev/test-users';

const SEED = join(__dirname, '../../../../../../supabase/seed.sql');

describe('test users', () => {
  it('match the seed users', () => {
    const rows = [
      ...readFileSync(SEED, 'utf8').matchAll(/'[\w-]+'::uuid, '([^']+)', '([^']+)', '([^']+)'/g),
    ].map(([, email, username, displayName]) => ({ email, username, displayName }));
    expect(TEST_USERS).toEqual(rows);
  });

  it('can only be switched in a local dev build', () => {
    expect(canSwitchTestUser('local', true)).toBe(true);
    expect(canSwitchTestUser('local', false)).toBe(false);
    expect(canSwitchTestUser('production', true)).toBe(false);
    expect(canSwitchTestUser('production', false)).toBe(false);
  });
});
