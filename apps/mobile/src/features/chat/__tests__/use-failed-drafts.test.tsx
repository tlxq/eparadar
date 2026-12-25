import { describe, expect, it, jest } from '@jest/globals';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { Message } from '@/features/chat/api';
import { useFailedDrafts } from '@/features/chat/hooks';
import { createTestQueryClient } from '@/test-utils/query-client';

jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));

const draft = {
  id: 'd1',
  conversation_id: 'c1',
  sender_id: 'me',
  body: 'Hej',
  image_path: null,
  post_id: null,
  meetup_id: null,
  reply_to_id: null,
  created_at: '2026-12-11T12:00:00.000Z',
  sender: null,
  reactions: [],
  pending: true,
} as Message;

describe('useFailedDrafts', () => {
  it('keeps a failed message after leaving the chat and a full refresh', async () => {
    const client = createTestQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const first = await renderHook(() => useFailedDrafts('c1'), { wrapper });
    await act(async () => first.result.current.add(draft));
    await first.unmount();
    await act(async () => {
      await client.invalidateQueries();
    });

    const again = await renderHook(() => useFailedDrafts('c1'), { wrapper });
    expect(again.result.current.failed).toEqual([{ ...draft, pending: false, failed: true }]);

    await act(async () => again.result.current.remove('d1'));
    await waitFor(() => expect(again.result.current.failed).toEqual([]));
  });
});
