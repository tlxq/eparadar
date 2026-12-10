import { describe, expect, it, jest } from '@jest/globals';
import { renderHook, waitFor } from '@testing-library/react-native';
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

function location(user_id: string, sharing_until: string | null) {
  return { user_id, sharing_enabled: true, sharing_until };
}

describe('useFriendLocations', () => {
  it('leaves out a friend whose sharing time has passed since the fetch', async () => {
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
    expect(result.current.data?.map((l) => l.user_id)).toEqual(['kim', 'alex']);
  });
});
