import { describe, expect, it, jest } from '@jest/globals';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

import { parseTypingPayload } from '../typing';

const peers = new Map([['u-2', 'Bo']]);

describe('parseTypingPayload', () => {
  it('takes the name from the member list, not the payload', () => {
    expect(parseTypingPayload({ userId: 'u-2', name: 'Fake' }, peers)).toEqual({
      userId: 'u-2',
      name: 'Bo',
      stopped: false,
    });
  });

  it('reads the stopped flag', () => {
    expect(parseTypingPayload({ userId: 'u-2', stopped: true }, peers)?.stopped).toBe(true);
  });

  it('ignores a user who is not another member', () => {
    expect(parseTypingPayload({ userId: 'u-9', name: 'Eve' }, peers)).toBeNull();
  });

  it('ignores my own id, which is not in the peer list', () => {
    expect(parseTypingPayload({ userId: 'me', name: 'Me' }, peers)).toBeNull();
  });

  it('ignores a conversation with no known members', () => {
    expect(parseTypingPayload({ userId: 'u-2' }, undefined)).toBeNull();
  });

  it('ignores malformed payloads', () => {
    expect(parseTypingPayload(null, peers)).toBeNull();
    expect(parseTypingPayload('x', peers)).toBeNull();
    expect(parseTypingPayload({ userId: 5 }, peers)).toBeNull();
  });
});
