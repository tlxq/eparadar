import { describe, expect, it, jest } from '@jest/globals';

import { retryWhenTokenTooFresh } from '@/lib/retry-fresh-token';

const reply = (status: number, body: object) => new Response(JSON.stringify(body), { status });
const tooFresh = () => reply(401, { code: 'PGRST303', message: 'JWT issued at future' });

describe('retryWhenTokenTooFresh', () => {
  it('asks again once when PostgREST says the token is from the future', async () => {
    const ok = reply(200, []);
    const retry = jest.fn<() => Promise<Response>>().mockResolvedValue(ok);
    expect(await retryWhenTokenTooFresh(tooFresh(), retry, 0)).toBe(ok);
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('passes other answers through without asking again', async () => {
    const retry = jest.fn<() => Promise<Response>>();
    for (const response of [
      reply(200, []),
      reply(401, { code: 'PGRST301' }),
      reply(403, { code: 'PGRST303', message: 'JWT issued at future' }),
      reply(401, { code: 'PGRST303', message: 'JWT expired' }),
      reply(401, { code: 'PGRST303' }),
      new Response('nope', { status: 401 }),
    ]) {
      expect(await retryWhenTokenTooFresh(response, retry, 0)).toBe(response);
    }
    expect(retry).not.toHaveBeenCalled();
  });

  it('returns the second answer even when it fails again', async () => {
    const second = tooFresh();
    const retry = jest.fn<() => Promise<Response>>().mockResolvedValue(second);
    expect(await retryWhenTokenTooFresh(tooFresh(), retry, 0)).toBe(second);
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
