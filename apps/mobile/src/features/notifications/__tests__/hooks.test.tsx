import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import type { NotificationItem } from '@/features/notifications/api';
import { QueryWrapper } from '@/test-utils/query-client';

const mockHasNew = jest.fn<() => Promise<boolean>>();
const mockSeenUntil = jest.fn<() => Promise<string | null>>();
const mockMark = jest.fn<() => Promise<void>>();
const mockPage = jest.fn<(cursor: unknown) => Promise<NotificationItem[]>>();

jest.mock('@/features/notifications/api', () => ({
  NOTIFICATIONS_PAGE_SIZE: 2,
  fetchHasNewNotifications: () => mockHasNew(),
  fetchNotificationsSeenUntil: () => mockSeenUntil(),
  markNotificationsSeen: () => mockMark(),
  fetchNotifications: (cursor: unknown) => mockPage(cursor),
}));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));

import {
  useHasNewNotifications,
  useNewSinceOpened,
  useNotificationPages,
} from '@/features/notifications/hooks';

function item(id: string, createdAt: string): NotificationItem {
  return {
    id,
    kind: 'post_reaction',
    createdAt,
    actor: null,
    actorId: 'a',
    postId: 'p',
    meetupId: null,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockMark.mockResolvedValue(undefined);
});

describe('useHasNewNotifications', () => {
  it('shows the dot when there is something new', async () => {
    mockHasNew.mockResolvedValue(true);
    const { result } = await renderHook(() => useHasNewNotifications(), { wrapper: QueryWrapper });
    await waitFor(() => expect(result.current).toBe(true));
  });

  it('shows no dot when there is nothing new, or when asking fails', async () => {
    mockHasNew.mockResolvedValue(false);
    const quiet = await renderHook(() => useHasNewNotifications(), { wrapper: QueryWrapper });
    await waitFor(() => expect(mockHasNew).toHaveBeenCalled());
    expect(quiet.result.current).toBe(false);

    mockHasNew.mockRejectedValue(new Error('offline'));
    const failing = await renderHook(() => useHasNewNotifications(), { wrapper: QueryWrapper });
    await waitFor(() => expect(mockHasNew).toHaveBeenCalledTimes(2));
    expect(failing.result.current).toBe(false);
  });
});

describe('useNotificationPages', () => {
  it('asks for the next page after the last item, until a short page', async () => {
    mockPage
      .mockResolvedValueOnce([
        item('n3', '2026-12-25T10:00:00Z'),
        item('n2', '2026-12-25T09:00:00Z'),
      ])
      .mockResolvedValueOnce([item('n1', '2026-12-25T08:00:00Z')]);
    const { result } = await renderHook(() => useNotificationPages(), { wrapper: QueryWrapper });
    await waitFor(() => expect(result.current.hasNextPage).toBe(true));
    await act(async () => {
      await result.current.fetchNextPage();
    });
    expect(mockPage).toHaveBeenNthCalledWith(1, null);
    expect(mockPage).toHaveBeenNthCalledWith(2, { createdAt: '2026-12-25T09:00:00Z', id: 'n2' });
    await waitFor(() => expect(result.current.hasNextPage).toBe(false));
  });
});

describe('useNewSinceOpened', () => {
  it('marks what came after the last time as new, and tells the server it was seen', async () => {
    mockSeenUntil.mockResolvedValue('2026-12-25T09:30:00+00:00');
    const { result } = await renderHook(() => useNewSinceOpened(true), { wrapper: QueryWrapper });
    await waitFor(() => expect(mockMark).toHaveBeenCalledTimes(1));
    expect(result.current(item('n1', '2026-12-25T10:00:00+00:00'))).toBe(true);
    expect(result.current(item('n2', '2026-12-25T09:00:00+00:00'))).toBe(false);
  });

  it('does not tell the server before the list has loaded', async () => {
    mockSeenUntil.mockResolvedValue(null);
    const { rerender } = await renderHook(
      ({ loaded }: { loaded: boolean }) => useNewSinceOpened(loaded),
      { wrapper: QueryWrapper, initialProps: { loaded: false } },
    );
    await waitFor(() => expect(mockSeenUntil).toHaveBeenCalled());
    expect(mockMark).not.toHaveBeenCalled();
    await rerender({ loaded: true });
    await waitFor(() => expect(mockMark).toHaveBeenCalledTimes(1));
  });

  it('marks everything as new the first time', async () => {
    mockSeenUntil.mockResolvedValue(null);
    const { result } = await renderHook(() => useNewSinceOpened(true), { wrapper: QueryWrapper });
    await waitFor(() => expect(mockMark).toHaveBeenCalled());
    expect(result.current(item('n1', '2020-01-01T00:00:00Z'))).toBe(true);
  });

  it('marks nothing as new when the seen time cannot be read', async () => {
    mockSeenUntil.mockRejectedValue(new Error('offline'));
    const { result } = await renderHook(() => useNewSinceOpened(true), { wrapper: QueryWrapper });
    await waitFor(() => expect(mockMark).toHaveBeenCalled());
    expect(result.current(item('n1', '2026-01-01T00:00:00Z'))).toBe(false);
  });
});
