import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const createSignedUrls = jest.fn<(paths: string[], ttl: number) => Promise<unknown>>();
const mockFrom = jest.fn((_bucket: string) => ({ createSignedUrls }));

jest.mock('@/lib/supabase', () => ({
  supabase: { storage: { from: (b: string) => mockFrom(b) } },
}));

import { SIGNED_URL_TTL_S, signedUrlBatched, signedUrls } from '@/lib/storage';

describe('storage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('signs many paths into a map', async () => {
    createSignedUrls.mockResolvedValue({
      data: [
        { path: 'a', signedUrl: 'u-a' },
        { path: 'b', signedUrl: null },
      ],
      error: null,
    });
    const urls = await signedUrls('spot-photos', ['a', 'b']);
    expect(urls.get('a')).toBe('u-a');
    expect(urls.has('b')).toBe(false);
  });

  it('skips the call without paths', async () => {
    expect((await signedUrls('spot-photos', [])).size).toBe(0);
    expect(createSignedUrls).not.toHaveBeenCalled();
  });

  it('signs paths asked for together in one call', async () => {
    createSignedUrls.mockResolvedValue({
      data: [
        { path: 'a', signedUrl: 'u-a' },
        { path: 'b', signedUrl: 'u-b' },
      ],
      error: null,
    });
    const [a, b, again] = await Promise.all([
      signedUrlBatched('avatars', 'a'),
      signedUrlBatched('avatars', 'b'),
      signedUrlBatched('avatars', 'a'),
    ]);
    expect([a, b, again]).toEqual(['u-a', 'u-b', 'u-a']);
    expect(createSignedUrls).toHaveBeenCalledTimes(1);
    expect(createSignedUrls).toHaveBeenCalledWith(['a', 'b'], SIGNED_URL_TTL_S);
  });

  it('rejects a path the batch could not sign', async () => {
    createSignedUrls.mockResolvedValue({ data: [{ path: 'a', signedUrl: 'u-a' }], error: null });
    const results = await Promise.allSettled([
      signedUrlBatched('avatars', 'a'),
      signedUrlBatched('avatars', 'gone'),
    ]);
    expect(results.map((r) => r.status)).toEqual(['fulfilled', 'rejected']);
  });

  it('rejects every path when the batch fails', async () => {
    createSignedUrls.mockResolvedValue({ data: null, error: new Error('nej') });
    await expect(signedUrlBatched('avatars', 'a')).rejects.toThrow('nej');
  });
});
