import { describe, expect, it } from '@jest/globals';

import { msUntilTokenSettled } from '@/lib/fresh-token-wait';

const bearer = (iat: number) =>
  `Bearer h.${Buffer.from(JSON.stringify({ iat })).toString('base64url')}.s`;

describe('msUntilTokenSettled', () => {
  const issued = 1_797_113_351;

  it('holds a token used in the second it was issued', () => {
    expect(msUntilTokenSettled(bearer(issued), issued * 1000 + 850)).toBe(400);
  });

  it('lets an older token through', () => {
    expect(msUntilTokenSettled(bearer(issued), issued * 1000 + 5000)).toBe(0);
  });

  it('never holds longer than the settle time', () => {
    expect(msUntilTokenSettled(bearer(issued), issued * 1000 - 60_000)).toBe(1250);
  });

  it.each([null, 'Bearer sb_publishable_abc', 'Bearer a.b.c', 'Basic x'])('ignores %s', (value) => {
    expect(msUntilTokenSettled(value, Date.now())).toBe(0);
  });
});
