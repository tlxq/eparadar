import { describe, expect, it } from '@jest/globals';

import { usernameCandidate } from '@/features/auth/username-suggestion';
import { usernameError } from '@/features/auth/validation';

describe('usernameCandidate', () => {
  it('adds a two digit number', () => {
    expect(usernameCandidate('kim_t', () => 0)).toBe('kim_t10');
    expect(usernameCandidate('kim_t', () => 0.999)).toBe('kim_t99');
  });

  it('keeps a long name inside the length limit', () => {
    const candidate = usernameCandidate('a'.repeat(20), () => 0.5);
    expect(candidate).toBe(`${'a'.repeat(18)}55`);
    expect(usernameError(candidate)).toBeNull();
  });
});
