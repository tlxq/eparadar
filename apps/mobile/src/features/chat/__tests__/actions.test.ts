import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { createTestQueryClient } from '@/test-utils/query-client';
import { useConfirmStore } from '@/store/confirm';

const mockClear = jest.fn(async (_id: string) => undefined);

jest.mock('@/features/chat/api', () => ({
  clearConversation: (id: string) => mockClear(id),
  leaveConversation: jest.fn(),
  setConversationMute: jest.fn(),
  MUTE_FOREVER: 'infinity',
}));

import { confirmClearChat } from '@/features/chat/actions';

beforeEach(() => {
  jest.clearAllMocks();
});

describe('confirmClearChat', () => {
  it('does nothing when the user cancels', async () => {
    const result = confirmClearChat(createTestQueryClient(), 'me', 'c1');
    useConfirmStore.getState().answer(false);
    expect(await result).toBe(false);
    expect(mockClear).not.toHaveBeenCalled();
  });

  it('clears the chat and refreshes the list once confirmed', async () => {
    const queryClient = createTestQueryClient();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    const result = confirmClearChat(queryClient, 'me', 'c1');
    expect(useConfirmStore.getState().request?.message).toContain('bara');
    useConfirmStore.getState().answer(true);
    expect(await result).toBe(true);
    expect(mockClear).toHaveBeenCalledWith('c1');
    expect(invalidate).toHaveBeenCalled();
  });
});
