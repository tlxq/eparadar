import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { addComment } from '@/features/feed/api';
import { useAddComment, usePendingComments } from '@/features/feed/hooks';
import { createTestQueryClient } from '@/test-utils/query-client';

jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/hooks/use-realtime-table', () => ({ useRealtimeTable: () => undefined }));
jest.mock('@/features/profile/hooks', () => ({
  useProfile: () => ({
    data: { id: 'me', username: 'me', display_name: 'Jag', avatar_url: null },
  }),
}));
jest.mock('@/features/feed/api', () => ({ addComment: jest.fn() }));

const add = addComment as jest.MockedFunction<typeof addComment>;

function setup() {
  const client = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => ({ actions: useAddComment('p1'), pending: usePendingComments('p1') }), {
    wrapper,
  });
}

describe('adding a comment', () => {
  beforeEach(() => {
    add.mockReset();
  });

  it('shows the comment at once as sending, then drops it when the server has answered', async () => {
    let finish: () => void = () => {};
    add.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    const { result } = await setup();
    await act(async () => result.current.actions.send('Hej'));
    await waitFor(() =>
      expect(result.current.pending).toMatchObject([
        { body: 'Hej', sendState: 'sending', author_id: 'me', author: { display_name: 'Jag' } },
      ]),
    );
    await act(async () => finish());
    await waitFor(() => expect(result.current.pending).toHaveLength(0));
  });

  it('keeps the text as failed, and a retry sends it again in its place', async () => {
    add.mockRejectedValueOnce(new Error('offline'));
    const { result } = await setup();
    await act(async () => result.current.actions.send('Hej'));
    await waitFor(() => expect(result.current.pending[0]?.sendState).toBe('failed'));
    expect(result.current.pending[0].body).toBe('Hej');

    add.mockResolvedValueOnce(undefined);
    await act(async () => result.current.actions.retry(result.current.pending[0]));
    await waitFor(() => expect(result.current.pending).toHaveLength(0));
    expect(add).toHaveBeenCalledTimes(2);
    expect(add).toHaveBeenLastCalledWith({ postId: 'p1', authorId: 'me', body: 'Hej' });
  });
});
