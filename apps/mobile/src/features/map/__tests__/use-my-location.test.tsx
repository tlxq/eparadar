import { describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test-utils/query-client';

const mockFetch = jest.fn<() => Promise<unknown>>();

jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/features/map/api', () => ({
  fetchFriendLocations: jest.fn(),
  fetchMyLocation: () => mockFetch(),
}));

import { useMyLocation } from '@/features/map/hooks';

function setup() {
  const client = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useMyLocation(), { wrapper });
}

describe('useMyLocation', () => {
  it('has no data while loading', async () => {
    mockFetch.mockReset();
    mockFetch.mockReturnValue(new Promise(() => undefined));
    const { result } = await setup();
    expect(result.current.data).toBeUndefined();
    expect(result.current.isPending).toBe(true);
  });

  it('keeps no data after a failure', async () => {
    mockFetch.mockReset();
    mockFetch.mockRejectedValue(new Error('offline'));
    const { result } = await setup();
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });

  it('returns null for a person who has never shared', async () => {
    mockFetch.mockReset();
    mockFetch.mockResolvedValue(null);
    const { result } = await setup();
    await waitFor(() => expect(result.current.data).toBeNull());
  });

  it('turns a timed hide that has run out into no hide', async () => {
    mockFetch.mockReset();
    mockFetch.mockResolvedValue({
      sharing_enabled: true,
      hidden_until: new Date(Date.now() - 60000).toISOString(),
    });
    const { result } = await setup();
    await waitFor(() => expect(result.current.data).toBeTruthy());
    expect(result.current.data?.hidden_until).toBeNull();
  });

  it('asks again by itself after a failure and stops when it works', async () => {
    jest.useFakeTimers();
    try {
      mockFetch.mockReset();
      mockFetch
        .mockRejectedValueOnce(new Error('offline'))
        .mockResolvedValue({ sharing_enabled: true, hidden_until: null });
      const { result } = await setup();
      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(mockFetch).toHaveBeenCalledTimes(1);
      await act(async () => {
        await jest.advanceTimersByTimeAsync(15000);
      });
      await waitFor(() => expect(result.current.data?.sharing_enabled).toBe(true));
      expect(mockFetch).toHaveBeenCalledTimes(2);
      await act(async () => {
        await jest.advanceTimersByTimeAsync(120000);
      });
      expect(mockFetch).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });
});
