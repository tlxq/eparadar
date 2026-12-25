import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useSignedPhoto } from '@/hooks/use-signed-url';
import { QueryWrapper } from '@/test-utils/query-client';

const mockSign = jest.fn<(bucket: string, path: string) => Promise<string>>();

jest.mock('@/lib/storage', () => ({
  signedUrlBatched: (bucket: string, path: string) => mockSign(bucket, path),
}));

beforeEach(() => {
  mockSign.mockReset();
});

describe('useSignedPhoto', () => {
  it('is none without a path and never asks for a link', async () => {
    const { result } = await renderHook(() => useSignedPhoto('post-images', null), {
      wrapper: QueryWrapper,
    });
    expect(result.current).toMatchObject({ state: 'none', url: null });
    expect(mockSign).not.toHaveBeenCalled();
  });

  it('is pending while the link is fetched, then ready with the url', async () => {
    mockSign.mockResolvedValue('https://signed/a');
    const { result } = await renderHook(() => useSignedPhoto('post-images', 'me/a.jpg'), {
      wrapper: QueryWrapper,
    });
    expect(result.current).toMatchObject({ state: 'pending', url: null });
    await waitFor(() =>
      expect(result.current).toMatchObject({ state: 'ready', url: 'https://signed/a' }),
    );
    expect(mockSign).toHaveBeenCalledWith('post-images', 'me/a.jpg');
  });

  it('is failed when the link cannot be made', async () => {
    mockSign.mockRejectedValue(new Error('nej'));
    const { result } = await renderHook(() => useSignedPhoto('post-images', 'me/a.jpg'), {
      wrapper: QueryWrapper,
    });
    await waitFor(() => expect(result.current).toMatchObject({ state: 'failed', url: null }));
  });

  it('asks for a new link when retry is called after a failure', async () => {
    mockSign.mockRejectedValueOnce(new Error('nej')).mockResolvedValue('https://signed/b');
    const { result } = await renderHook(() => useSignedPhoto('post-images', 'me/a.jpg'), {
      wrapper: QueryWrapper,
    });
    await waitFor(() => expect(result.current.state).toBe('failed'));
    await act(async () => result.current.retry());
    await waitFor(() =>
      expect(result.current).toMatchObject({ state: 'ready', url: 'https://signed/b' }),
    );
    expect(mockSign).toHaveBeenCalledTimes(2);
  });
});
