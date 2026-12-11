import { describe, expect, it, jest } from '@jest/globals';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useBlockUser, useUnblockUser } from '@/features/friends/hooks';
import { queryKeys } from '@/lib/query-keys';
import { createTestQueryClient } from '@/test-utils/query-client';

jest.mock('@/features/friends/api', () => ({
  blockUser: jest.fn(async () => undefined),
  unblockUser: jest.fn(async () => undefined),
}));

jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/lib/push-notifications', () => ({ maybeRequestNotificationPermission: jest.fn() }));

const screensWithThePerson = [
  queryKeys.posts(),
  queryKeys.mapPosts(),
  queryKeys.conversations('me'),
  queryKeys.messages('c1'),
  queryKeys.friendLocations('me'),
  queryKeys.allNearby('me'),
  queryKeys.meetups(),
];

describe.each([
  ['useBlockUser', useBlockUser],
  ['useUnblockUser', useUnblockUser],
])('%s', (_name, useHook) => {
  it('refreshes every screen the person can appear on', async () => {
    const client = createTestQueryClient();
    for (const key of screensWithThePerson) client.setQueryData(key, []);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = await renderHook(() => useHook(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync('them');
    });
    for (const key of screensWithThePerson) {
      expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    }
  });
});
