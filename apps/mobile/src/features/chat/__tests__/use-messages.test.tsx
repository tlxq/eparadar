import { describe, expect, it, jest } from '@jest/globals';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { Message } from '@/features/chat/api';
import { useMessages } from '@/features/chat/hooks';
import { queryKeys } from '@/lib/query-keys';
import { createTestQueryClient } from '@/test-utils/query-client';

const mockFetch = jest.fn(async (_id: string): Promise<Message[]> => []);

jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/features/chat/api', () => ({
  ...(jest.requireActual('@/features/chat/api') as object),
  fetchMessages: (id: string) => mockFetch(id),
}));

const message = (id: string, extra: Partial<Message> = {}) =>
  ({ id, conversation_id: 'c1', sender_id: 'me', body: id, ...extra }) as Message;

describe('useMessages', () => {
  it('keeps a message that is still sending when a refetch returns', async () => {
    const client = createTestQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    mockFetch.mockResolvedValue([message('a')]);
    const { result } = await renderHook(() => useMessages('c1'), { wrapper });
    await waitFor(() => expect(result.current.data?.map((m) => m.id)).toEqual(['a']));

    client.setQueryData<Message[]>(queryKeys.messages('c1'), (current) => [
      ...(current ?? []),
      message('draft', { pending: true }),
    ]);
    mockFetch.mockResolvedValue([message('a'), message('b')]);
    await client.invalidateQueries({ queryKey: queryKeys.messages('c1') });

    await waitFor(() => expect(result.current.data?.map((m) => m.id)).toEqual(['a', 'b', 'draft']));

    mockFetch.mockResolvedValue([message('a'), message('b'), message('draft')]);
    await client.invalidateQueries({ queryKey: queryKeys.messages('c1') });
    await waitFor(() => {
      expect(result.current.data?.map((m) => m.id)).toEqual(['a', 'b', 'draft']);
      expect(result.current.data?.[2].pending).toBeUndefined();
    });
  });
});
