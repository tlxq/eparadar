import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { fakeQuery as query } from '@/test-utils/supabase-query';

const mockFrom = jest.fn((_table: string) => query({ data: [], error: null }));
const mockRpc = jest.fn(async (_name: string) => ({
  data: null as unknown,
  error: null as unknown,
}));

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: (table: string) => mockFrom(table),
    rpc: (name: string) => mockRpc(name),
  },
}));

import {
  fetchHasNewNotifications,
  fetchNotifications,
  fetchNotificationsSeenUntil,
  markNotificationsSeen,
} from '@/features/notifications/api';

const missingTable = { code: 'PGRST205', message: 'Could not find the table' };
const missingFunction = { code: 'PGRST202', message: 'Could not find the function' };
const failure = { code: '42501', message: 'denied' };

function row(
  id: string,
  kind = 'post_comment',
  actor: unknown = { id: 'a1', display_name: 'Kim', avatar_url: null },
) {
  return {
    id,
    kind,
    created_at: '2026-12-25T10:00:00+00:00',
    actor_id: 'a1',
    post_id: 'p1',
    meetup_id: null,
    actor,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('fetchNotifications', () => {
  it('maps rows to items with the actor', async () => {
    mockFrom.mockReturnValueOnce(query({ data: [row('n1')], error: null }));
    await expect(fetchNotifications(null)).resolves.toEqual([
      {
        id: 'n1',
        kind: 'post_comment',
        createdAt: '2026-12-25T10:00:00+00:00',
        actor: { id: 'a1', display_name: 'Kim', avatar_url: null },
        actorId: 'a1',
        postId: 'p1',
        meetupId: null,
      },
    ]);
  });

  it('keeps a row whose actor profile is missing, and drops a kind it does not know', async () => {
    mockFrom.mockReturnValueOnce(
      query({ data: [row('n1', 'meetup_invite', null), row('n2', 'something_new')], error: null }),
    );
    const items = await fetchNotifications({ createdAt: '2026-12-25T11:00:00+00:00', id: 'n9' });
    expect(items.map((item) => [item.id, item.actor])).toEqual([['n1', null]]);
  });

  it('is an empty list, not an error, when the server has no such table yet', async () => {
    mockFrom.mockReturnValueOnce(query({ data: null, error: missingTable }));
    await expect(fetchNotifications(null)).resolves.toEqual([]);
  });

  it('still throws on other errors', async () => {
    mockFrom.mockReturnValueOnce(query({ data: null, error: failure }));
    await expect(fetchNotifications(null)).rejects.toBe(failure);
  });
});

describe('fetchHasNewNotifications', () => {
  it('is the answer from the server', async () => {
    mockRpc.mockResolvedValueOnce({ data: true, error: null });
    await expect(fetchHasNewNotifications()).resolves.toBe(true);
    mockRpc.mockResolvedValueOnce({ data: false, error: null });
    await expect(fetchHasNewNotifications()).resolves.toBe(false);
  });

  it('is no dot when the server does not have the function yet', async () => {
    mockRpc.mockResolvedValueOnce({ data: null, error: missingFunction });
    await expect(fetchHasNewNotifications()).resolves.toBe(false);
  });

  it('throws on other errors', async () => {
    mockRpc.mockResolvedValueOnce({ data: null, error: failure });
    await expect(fetchHasNewNotifications()).rejects.toBe(failure);
  });
});

describe('seen', () => {
  it('reads the seen time, and has none on an old server', async () => {
    mockFrom.mockReturnValueOnce(
      query({ data: { seen_until: '2026-12-25T09:00:00Z' }, error: null }),
    );
    await expect(fetchNotificationsSeenUntil('me')).resolves.toBe('2026-12-25T09:00:00Z');
    mockFrom.mockReturnValueOnce(query({ data: null, error: missingTable }));
    await expect(fetchNotificationsSeenUntil('me')).resolves.toBeNull();
  });

  it('marks seen, and does nothing on an old server', async () => {
    await markNotificationsSeen();
    expect(mockRpc).toHaveBeenCalledWith('mark_notifications_seen');
    mockRpc.mockResolvedValueOnce({ data: null, error: missingFunction });
    await expect(markNotificationsSeen()).resolves.toBeUndefined();
  });
});
