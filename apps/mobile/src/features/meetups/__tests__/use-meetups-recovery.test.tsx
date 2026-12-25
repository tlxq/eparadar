import { describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test-utils/query-client';

const mockFetch = jest.fn<() => Promise<unknown[]>>();

jest.mock('@/features/meetups/api', () => ({
  ...jest.requireActual<object>('@/features/meetups/api'),
  fetchMeetups: () => mockFetch(),
}));
jest.mock('@/hooks/use-realtime-table', () => ({ useRealtimeTable: jest.fn() }));

import { useMeetups } from '@/features/meetups/hooks';

describe('useMeetups', () => {
  it('asks again by itself after a failure and stops when it works', async () => {
    jest.useFakeTimers();
    try {
      mockFetch.mockReset();
      mockFetch.mockRejectedValueOnce(new Error('offline')).mockResolvedValue([]);
      const client = createTestQueryClient();
      const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      );
      const { result } = await renderHook(() => useMeetups(), { wrapper });
      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(mockFetch).toHaveBeenCalledTimes(1);
      await act(async () => {
        await jest.advanceTimersByTimeAsync(15000);
      });
      await waitFor(() => expect(result.current.data).toEqual([]));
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
