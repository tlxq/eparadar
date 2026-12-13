import { describe, expect, it, jest } from '@jest/globals';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useNewPostsPill, usePostLive } from '@/features/feed/hooks';
import type { Post } from '@/features/feed/api';
import { queryKeys } from '@/lib/query-keys';
import { createTestQueryClient } from '@/test-utils/query-client';

type Handler = (payload: Record<string, unknown>) => void;
const handlers: Record<string, Handler> = {};

jest.mock('@/hooks/use-realtime-table', () => ({
  useRealtimeTable: ({ table, onChange }: { table: string; onChange: Handler }) => {
    handlers[table] = onChange;
  },
}));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/features/feed/api', () => ({}));
jest.mock('@/features/profile/hooks', () => ({ useProfile: () => ({ data: null }) }));

const loaded = [{ id: 'p1' }] as Post[];

describe('useNewPostsPill', () => {
  it('counts friends posts that are not in the list, never my own', async () => {
    const { result } = await renderHook(() => useNewPostsPill(loaded));
    await act(async () => {
      handlers.posts({ new: { id: 'p2', author_id: 'them' } });
      handlers.posts({ new: { id: 'p2', author_id: 'them' } });
      handlers.posts({ new: { id: 'p3', author_id: 'me' } });
      handlers.posts({ new: { id: 'p1', author_id: 'them' } });
    });
    expect(result.current.count).toBe(1);
    await act(async () => result.current.clear());
    expect(result.current.count).toBe(0);
  });
});

describe('usePostLive', () => {
  it('refreshes the post page for its own post and for deletes', async () => {
    const client = createTestQueryClient();
    const spy = jest.spyOn(client, 'invalidateQueries');
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    await renderHook(() => usePostLive('p1'), { wrapper });
    handlers.post_comments({ eventType: 'INSERT', new: { post_id: 'other' } });
    expect(spy).not.toHaveBeenCalled();
    handlers.post_comments({ eventType: 'INSERT', new: { post_id: 'p1' } });
    expect(spy).toHaveBeenCalledWith({ queryKey: queryKeys.postComments('p1') });
    spy.mockClear();
    handlers.post_reactions({ eventType: 'DELETE', old: { id: 'x' } });
    expect(spy).toHaveBeenCalledWith({ queryKey: queryKeys.post('p1') });
  });
});
