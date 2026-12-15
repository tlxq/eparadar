import { describe, expect, it, jest } from '@jest/globals';
import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test-utils/query-client';

const mockFetch = jest.fn<() => Promise<unknown[]>>();

jest.mock('@/lib/platform', () => ({ ON_WEB: true }));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/features/map/api', () => ({
  fetchFriendLocations: () => mockFetch(),
  fetchMyLocation: jest.fn(),
}));

import { useFriendLocations } from '@/features/map/hooks';

describe('useFriendLocations on the web', () => {
  it('shows the friends who share on the web map', async () => {
    mockFetch.mockResolvedValue([{ user_id: 'kim', sharing_enabled: true, sharing_until: null }]);
    const client = createTestQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = await renderHook(() => useFriendLocations(), { wrapper });
    await waitFor(() => expect(result.current.data?.map((l) => l.user_id)).toEqual(['kim']));
  });
});
