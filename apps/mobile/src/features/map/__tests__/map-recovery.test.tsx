import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test-utils/query-client';

const mockFetchMapPosts = jest.fn<() => Promise<unknown>>();
const mockFetchProfile = jest.fn<() => Promise<unknown>>();

jest.mock('@/features/feed/api', () => ({
  ...jest.requireActual<object>('@/features/feed/api'),
  fetchMapPosts: () => mockFetchMapPosts(),
}));
jest.mock('@/lib/profile', () => ({
  ...jest.requireActual<object>('@/lib/profile'),
  fetchProfile: () => mockFetchProfile(),
}));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'u1' }));

import { useMapPosts } from '@/features/feed/hooks';
import { useProfile } from '@/hooks/use-profile';

const cases = [
  { name: 'the inlägg on the map', useIt: () => useMapPosts(), fetch: mockFetchMapPosts },
  { name: 'your own profile', useIt: () => useProfile(), fetch: mockFetchProfile },
];

describe('what the map shows after the server was gone', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it.each(cases)('asks again for $name and stops when it works', async ({ useIt, fetch }) => {
    fetch.mockReset();
    fetch.mockRejectedValueOnce(new Error('offline')).mockResolvedValue([]);
    const client = createTestQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = await renderHook(() => useIt() as { isError: boolean; data: unknown }, {
      wrapper,
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(15000);
    });
    await waitFor(() => expect(result.current.data).toEqual([]));
    expect(fetch).toHaveBeenCalledTimes(2);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(120000);
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
