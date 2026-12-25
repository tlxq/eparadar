import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useScrollToTop: () => {},
  useNavigation: () => ({ addListener: () => () => {}, isFocused: () => true }),
}));
jest.mock('@/hooks/use-tab-bar-inset', () => ({
  useTabContentStyle: () => ({}),
  useTabBarInset: () => 0,
}));
jest.mock('@/hooks/use-query-error-toast', () => ({ useQueryErrorToast: jest.fn() }));
jest.mock('@/hooks/use-pull-refresh', () => ({
  usePullRefresh: () => ({ refreshing: false, onRefresh: jest.fn() }),
}));
jest.mock('@/features/feed/use-post-pages', () => ({
  usePostPages: () => ({
    data: { pages: [[]] },
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
    fetchNextPage: jest.fn(),
    hasNextPage: true,
    isFetchingNextPage: true,
  }),
}));
jest.mock('@/features/map/hooks', () => ({ useFriendLocations: () => ({ data: [] }) }));
jest.mock('@/features/friends/hooks', () => ({
  useFriends: () => ({ data: [{ id: 'f1' }], isLoading: false }),
}));
jest.mock('@/features/feed/hooks', () => ({
  useNewPostsPill: () => ({ count: 0, clear: jest.fn() }),
}));
jest.mock('@/features/feed/api', () => ({ fetchPosts: jest.fn() }));
jest.mock('@/features/feed/components/post-item', () => ({ PostItem: () => null }));
jest.mock('@/features/feed/components/post-actions-sheet', () => ({
  PostActionsSheet: () => null,
}));
jest.mock('@/features/feed/components/on-map-row', () => ({ OnMapRow: () => null }));
jest.mock('@/components/fab', () => ({ Fab: () => null }));

import FeedScreen from '@/app/(tabs)/feed';

describe('FeedScreen', () => {
  it('centers the spinner while older posts load', async () => {
    const screen = await render(<FeedScreen />);
    const spinner = screen.getByLabelText('Laddar fler inlägg');
    expect(StyleSheet.flatten(spinner.props.style).alignSelf).toBe('center');
  });
});
