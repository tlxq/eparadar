import { describe, expect, it, jest } from '@jest/globals';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useFriendshipsLive } from '@/features/friends/hooks';
import { queryKeys } from '@/lib/query-keys';
import { createTestQueryClient } from '@/test-utils/query-client';

type Handler = (payload: Record<string, unknown>) => void;
const handlers: Record<string, Handler> = {};

jest.mock('@/hooks/use-realtime-table', () => ({
  useRealtimeTable: ({ channelName, onChange }: { channelName: string; onChange: Handler }) => {
    handlers[channelName] = onChange;
  },
}));
jest.mock('@/features/friends/api', () => ({}));
jest.mock('@/lib/push-notifications', () => ({}));

describe('useFriendshipsLive', () => {
  it('reloads the friend pins when a sent request is accepted', async () => {
    const client = createTestQueryClient();
    const spy = jest.spyOn(client, 'invalidateQueries');
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    await renderHook(() => useFriendshipsLive('me'), { wrapper });
    handlers['friendships:requester:me']({ eventType: 'UPDATE', new: { status: 'accepted' } });
    expect(spy).toHaveBeenCalledWith({ queryKey: queryKeys.friends('me') });
    expect(spy).toHaveBeenCalledWith({ queryKey: queryKeys.friendLocations('me') });
  });
});
