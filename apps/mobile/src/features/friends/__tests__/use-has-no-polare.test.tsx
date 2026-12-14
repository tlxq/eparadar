import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { renderHook, waitFor } from '@testing-library/react-native';

import {
  useFriendRequests,
  useFriends,
  useHasNoPolare,
  useOutgoingRequests,
} from '@/features/friends/hooks';
import { QueryWrapper } from '@/test-utils/query-client';

const mockFriends = jest.fn<() => Promise<unknown[]>>();
const mockIncoming = jest.fn<() => Promise<unknown[]>>();
const mockOutgoing = jest.fn<() => Promise<unknown[]>>();

jest.mock('@/features/friends/api', () => ({
  fetchBlocked: jest.fn(),
  fetchFriends: () => mockFriends(),
  fetchPendingRequests: () => mockIncoming(),
  fetchOutgoingRequests: () => mockOutgoing(),
  sendFriendRequest: jest.fn(),
  respondToFriendRequest: jest.fn(),
}));

jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/lib/push-notifications', () => ({ maybeRequestNotificationPermission: jest.fn() }));

function useProbe() {
  const queries = [useFriends(), useFriendRequests(), useOutgoingRequests()];
  return { none: useHasNoPolare(), loaded: queries.every((q) => q.isSuccess) };
}

async function settled() {
  const { result } = await renderHook(() => useProbe(), { wrapper: QueryWrapper });
  await waitFor(() => expect(result.current.loaded).toBe(true));
  return result.current.none;
}

describe('useHasNoPolare', () => {
  beforeEach(() => {
    mockFriends.mockResolvedValue([]);
    mockIncoming.mockResolvedValue([]);
    mockOutgoing.mockResolvedValue([]);
  });

  it('is true with no polare and no requests', async () => {
    expect(await settled()).toBe(true);
  });

  it('is false while a request to you waits', async () => {
    mockIncoming.mockResolvedValue([{ id: 'r1' }]);
    expect(await settled()).toBe(false);
  });

  it('is false while your request waits', async () => {
    mockOutgoing.mockResolvedValue([{ id: 'r2' }]);
    expect(await settled()).toBe(false);
  });

  it('is false while the requests still load', async () => {
    mockIncoming.mockReturnValue(new Promise(() => {}));
    const { result } = await renderHook(() => useHasNoPolare(), { wrapper: QueryWrapper });
    await waitFor(() => expect(mockFriends).toHaveBeenCalled());
    expect(result.current).toBe(false);
  });
});
