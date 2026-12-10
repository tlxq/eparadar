import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { QueryWrapper } from '@/test-utils/query-client';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ code: 'k7p-2q' }),
}));
jest.mock('@/features/friends/friend-code', () => ({
  normalizeFriendCode: (code: string) => code.replace(/[^a-z0-9]/gi, '').toUpperCase(),
  redeemFriendCode: jest.fn(async () => ({
    outcome: 'invalid',
    user_id: null,
    display_name: null,
    avatar_url: null,
  })),
}));
jest.mock('@/features/chat/use-start-chat', () => ({
  useStartChat: () => ({ startChat: jest.fn(), busy: false }),
}));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'user-1' }));
jest.mock('@/lib/push-notifications', () => ({ maybeRequestNotificationPermission: jest.fn() }));
import { router } from 'expo-router';

import RedeemFriendCodeScreen from '@/app/friends/redeem';

describe('RedeemFriendCodeScreen', () => {
  it('Skanna igen goes back to the scanner', async () => {
    await render(
      <QueryWrapper>
        <RedeemFriendCodeScreen />
      </QueryWrapper>,
    );
    await fireEvent.press(await screen.findByText('Skanna igen'));
    expect(router.replace).toHaveBeenCalledWith('/friends/scan');
  });
});
