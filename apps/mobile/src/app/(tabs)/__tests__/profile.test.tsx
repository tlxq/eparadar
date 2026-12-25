import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';

import { createTestQueryClient } from '@/test-utils/query-client';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
const mockScrollToTop = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useScrollToTop: (ref: unknown) => mockScrollToTop(ref),
}));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/hooks/use-tab-bar-inset', () => ({
  useTabContentStyle: () => ({}),
  useTabBarInset: () => 0,
}));
jest.mock('@/hooks/use-pull-refresh', () => ({
  usePullRefresh: () => ({ refreshing: false, onRefresh: jest.fn() }),
}));
jest.mock('@/hooks/use-profile', () => ({
  useProfile: () => ({
    data: { id: 'me', username: 'kim_t', display_name: 'Kim' },
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  }),
}));
jest.mock('@/features/profile/hooks', () => ({
  useMyCars: () => ({ data: [], refetch: jest.fn() }),
  useMyPostCount: () => ({ data: 0, refetch: jest.fn() }),
  usePersonPosts: () => ({
    data: { pages: [[]] },
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
    fetchNextPage: jest.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
  }),
}));
jest.mock('@/features/friends/hooks', () => ({
  useFriends: () => ({ data: [], refetch: jest.fn() }),
}));
jest.mock('@/features/friends/polare-link', () => ({ sharePolareLink: jest.fn() }));
jest.mock('@/features/feed/components/post-item', () => ({ PostItem: () => null }));
jest.mock('@/features/feed/components/post-actions-sheet', () => ({
  PostActionsSheet: () => null,
}));
const mockStats: { hint: string; onPress: () => void }[] = [];
jest.mock('@/features/profile/components/profile-parts', () => ({
  CAR_CARD_WIDTH: 200,
  CarCard: () => null,
  EditProfileSheet: () => null,
  Stat: (props: { hint: string; onPress: () => void }) => {
    mockStats.push(props);
    return null;
  },
}));
jest.mock('@/lib/image-upload', () => ({ uploadAvatar: jest.fn() }));
jest.mock('@/lib/pick-image', () => ({ pickImage: jest.fn() }));

import ProfileScreen from '@/app/(tabs)/profile';

describe('ProfileScreen', () => {
  it('hands its own scroll ref to useScrollToTop', async () => {
    await render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ProfileScreen />
      </QueryClientProvider>,
    );
    const ref = mockScrollToTop.mock.calls[0]![0] as { current: { scrollTo: unknown } };
    expect(typeof ref.current.scrollTo).toBe('function');
  });

  it('stops below the header when the post count is tapped', async () => {
    const screen = await render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ProfileScreen />
      </QueryClientProvider>,
    );
    const layout = (values: object) => ({ nativeEvent: { layout: values } });
    await fireEvent(screen.getByTestId('screen-header'), 'layout', layout({ height: 70 }));
    await fireEvent(screen.getByText('Dina inlägg'), 'layout', layout({ y: 600 }));
    const ref = mockScrollToTop.mock.calls.at(-1)![0] as { current: { scrollTo: unknown } };
    const scrollTo = jest.fn();
    ref.current.scrollTo = scrollTo;
    mockStats.findLast((stat) => stat.hint === 'Visar dina inlägg')!.onPress();
    expect(scrollTo).toHaveBeenCalledWith({ y: 600 - 70 - 16 });
  });
});
