import { describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test-utils/query-client';

const mockFetch = jest.fn<() => Promise<unknown[]>>();

jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/features/map/api', () => ({
  fetchFriendLocations: () => mockFetch(),
  fetchMyLocation: jest.fn(),
}));

import { useFriendLocations } from '@/features/map/hooks';

function location(user_id: string, hidden_until: string | null) {
  return { user_id, sharing_enabled: true, hidden_until };
}

describe('useFriendLocations', () => {
  it('leaves out a friend who hid after the fetch and keeps one whose hide has ended', async () => {
    mockFetch.mockResolvedValue([
      location('kim', null),
      location('alex', new Date(Date.now() + 3600000).toISOString()),
      location('sam', new Date(Date.now() - 60000).toISOString()),
    ]);
    const client = createTestQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = await renderHook(() => useFriendLocations(), { wrapper });
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(result.current.data?.map((l) => l.user_id)).toEqual(['kim', 'sam']);
  });

  it('fetches again every minute so an expired pin leaves the map', async () => {
    jest.useFakeTimers();
    try {
      mockFetch.mockReset();
      mockFetch.mockResolvedValueOnce([location('sam', null)]).mockResolvedValue([]);
      const client = createTestQueryClient();
      const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      );
      const { result } = await renderHook(() => useFriendLocations(), { wrapper });
      await waitFor(() => expect(result.current.data).toHaveLength(1));
      await act(async () => {
        await jest.advanceTimersByTimeAsync(60000);
      });
      await waitFor(() => expect(result.current.data).toEqual([]));
      expect(mockFetch).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });
});
