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

const mockClearImages = jest.fn();
jest.mock('@/lib/image-cache', () => ({ clearImageCaches: () => mockClearImages() }));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/lib/push-notifications', () => ({ maybeRequestNotificationPermission: jest.fn() }));

const screensWithThePerson = [
  queryKeys.posts(),
  queryKeys.mapPosts(),
  queryKeys.conversations('me'),
  queryKeys.messages('c1'),
  queryKeys.friendLocations('me'),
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

describe('blocking someone', () => {
  it('clears the photos kept on the phone, and unblocking does not', async () => {
    const client = createTestQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    mockClearImages.mockClear();
    const unblock = await renderHook(() => useUnblockUser(), { wrapper });
    await act(async () => {
      await unblock.result.current.mutateAsync('them');
    });
    expect(mockClearImages).not.toHaveBeenCalled();
    const block = await renderHook(() => useBlockUser(), { wrapper });
    await act(async () => {
      await block.result.current.mutateAsync('them');
    });
    expect(mockClearImages).toHaveBeenCalledTimes(1);
  });
});
