import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { fakeQuery as query, type QueryResult as Result } from '@/test-utils/supabase-query';

const mockRemove = jest.fn(async (_paths: string[]) => ({ error: null }));
const mockRpc = jest.fn(async (_name: string, _args: unknown): Promise<Result> => ({
  error: null,
}));
const mockFrom = jest.fn((_table: string) => query({ data: null, error: null }));
const mockUpload = jest.fn(async (_bucket: string, path: string, _uri: string) => path);

jest.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: (name: string, args: unknown) => mockRpc(name, args),
    from: (table: string) => mockFrom(table),
    storage: { from: () => ({ remove: (paths: string[]) => mockRemove(paths) }) },
  },
}));
jest.mock('@/lib/image-upload', () => ({
  uploadFile: (bucket: string, path: string, uri: string) => mockUpload(bucket, path, uri),
}));

import {
  clearConversation,
  fetchConversations,
  fetchMessages,
  sendMessage,
  setGroupAvatar,
  unsendMessage,
} from '@/features/chat/api';
import { type Conversation } from '@/lib/chat-state';

const failure = { code: '42501', message: 'denied' };

beforeEach(() => {
  jest.clearAllMocks();
});

describe('sendMessage', () => {
  const input = { conversationId: 'c1', senderId: 'me', body: 'hej' };

  it('treats a duplicate of a retried message as sent', async () => {
    mockFrom.mockReturnValueOnce(query({ error: { code: '23505' } }));
    await expect(sendMessage({ ...input, id: 'm1' })).resolves.toBeUndefined();
  });

  it('fails on a duplicate when the message had no id of its own', async () => {
    mockFrom.mockReturnValueOnce(query({ error: { code: '23505' } }));
    await expect(sendMessage(input)).rejects.toEqual({ code: '23505' });
  });

  it('fails on any other error', async () => {
    mockFrom.mockReturnValueOnce(query({ error: failure }));
    await expect(sendMessage({ ...input, id: 'm1' })).rejects.toEqual(failure);
  });
});

describe('setGroupAvatar', () => {
  it('removes the new upload when the server refuses it', async () => {
    mockRpc.mockResolvedValueOnce({ data: null, error: failure });
    await expect(setGroupAvatar('c1', 'file://a.jpg')).rejects.toEqual(failure);
    const uploaded = mockUpload.mock.calls[0]?.[1];
    expect(uploaded).toMatch(/^c1\//);
    expect(mockRemove).toHaveBeenCalledWith([uploaded]);
  });

  it('removes the previous picture once the new one is saved', async () => {
    mockRpc.mockResolvedValueOnce({ data: 'c1/old', error: null });
    await setGroupAvatar('c1', 'file://a.jpg');
    expect(mockRemove).toHaveBeenCalledTimes(1);
    expect(mockRemove).toHaveBeenCalledWith(['c1/old']);
  });

  it('removes the previous picture when the picture is cleared', async () => {
    mockRpc.mockResolvedValueOnce({ data: 'c1/old', error: null });
    await setGroupAvatar('c1', null);
    expect(mockUpload).not.toHaveBeenCalled();
    expect(mockRemove).toHaveBeenCalledWith(['c1/old']);
  });
});

describe('unsendMessage', () => {
  it('removes the picture after the message is gone', async () => {
    await unsendMessage('m1', 'c1/pic.jpg');
    expect(mockRemove).toHaveBeenCalledWith(['c1/pic.jpg']);
  });

  it('keeps the picture when the server refuses', async () => {
    mockRpc.mockResolvedValueOnce({ error: failure });
    await expect(unsendMessage('m1', 'c1/pic.jpg')).rejects.toEqual(failure);
    expect(mockRemove).not.toHaveBeenCalled();
  });
});

describe('fetchConversations', () => {
  const chat = (id: string, created_at: string, last?: string) =>
    ({
      id,
      created_at,
      conversation_members: [],
      messages: last ? [{ created_at: last }] : [],
    }) as unknown as Conversation;

  it('puts the latest activity first and marks muted chats', async () => {
    mockFrom
      .mockReturnValueOnce(
        query({
          data: [
            chat('old', '2026-01-01T00:00:00Z'),
            chat('active', '2026-01-01T00:00:00Z', '2026-03-01T00:00:00Z'),
            chat('new', '2026-02-01T00:00:00Z'),
          ],
          error: null,
        }),
      )
      .mockReturnValueOnce(
        query({ data: [{ conversation_id: 'new', muted_until: 'infinity' }], error: null }),
      )
      .mockReturnValueOnce(query({ data: [], error: null }));
    const result = await fetchConversations();
    expect(result.map((c) => [c.id, c.muted_until])).toEqual([
      ['active', null],
      ['new', 'infinity'],
      ['old', null],
    ]);
  });

  it('fails when the mutes cannot be read', async () => {
    mockFrom
      .mockReturnValueOnce(query({ data: [], error: null }))
      .mockReturnValueOnce(query({ data: null, error: failure }))
      .mockReturnValueOnce(query({ data: [], error: null }));
    await expect(fetchConversations()).rejects.toEqual(failure);
  });

  it('fails when the cleared chats cannot be read', async () => {
    mockFrom
      .mockReturnValueOnce(query({ data: [], error: null }))
      .mockReturnValueOnce(query({ data: [], error: null }))
      .mockReturnValueOnce(query({ data: null, error: failure }));
    await expect(fetchConversations()).rejects.toEqual(failure);
  });

  it('hides a cleared chat until a newer message arrives', async () => {
    mockFrom
      .mockReturnValueOnce(
        query({
          data: [
            chat('cleared', '2026-01-01T00:00:00Z'),
            chat('back', '2026-01-01T00:00:00Z', '2026-03-01T00:00:00Z'),
            chat('plain', '2026-02-01T00:00:00Z'),
          ],
          error: null,
        }),
      )
      .mockReturnValueOnce(query({ data: [], error: null }))
      .mockReturnValueOnce(
        query({ data: [{ conversation_id: 'cleared' }, { conversation_id: 'back' }], error: null }),
      );
    const result = await fetchConversations();
    expect(result.map((c) => c.id)).toEqual(['back', 'plain']);
  });
});

describe('clearConversation', () => {
  it('asks the server to clear the chat for the caller', async () => {
    await clearConversation('c1');
    expect(mockRpc).toHaveBeenCalledWith('clear_conversation', { p_conversation_id: 'c1' });
  });

  it('fails when the server refuses', async () => {
    mockRpc.mockResolvedValueOnce({ error: failure });
    await expect(clearConversation('c1')).rejects.toEqual(failure);
  });
});

describe('fetchMessages', () => {
  it('asks for the newest messages and returns them oldest first', async () => {
    const calls: [string, unknown][] = [];
    const builder = query({
      data: [{ id: 'm3' }, { id: 'm2' }, { id: 'm1' }],
      error: null,
    });
    for (const name of ['order', 'limit']) {
      builder[name] = (...args: unknown[]) => {
        calls.push([name, args]);
        return builder;
      };
    }
    mockFrom.mockReturnValueOnce(builder);
    const rows = await fetchMessages('c1');
    expect(rows.map((row) => row.id)).toEqual(['m1', 'm2', 'm3']);
    expect(calls).toEqual([
      ['order', ['created_at', { ascending: false }]],
      ['limit', [1000]],
    ]);
  });
});
