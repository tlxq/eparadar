import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

const mockScrollToTop = jest.fn();
const mockRefetch = jest.fn();
const mockClear = jest.fn();
let mockCount = 0;
let mockFocused = true;
let mockFetching = false;
let mockRefreshing = false;
let mockHasNew = false;
const mockPush = jest.fn();
let mockTabPress: (() => void) | undefined;

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-router', () => ({
  router: { push: (path: string) => mockPush(path) },
  useScrollToTop: (ref: unknown) => mockScrollToTop(ref),
  useNavigation: () => ({
    addListener: (_name: string, listener: () => void) => {
      mockTabPress = listener;
      return () => {};
    },
    isFocused: () => mockFocused,
  }),
}));
jest.mock('@/hooks/use-tab-bar-inset', () => ({
  useTabContentStyle: () => ({}),
  useTabBarInset: () => 0,
}));
jest.mock('@/hooks/use-query-error-toast', () => ({ useQueryErrorToast: jest.fn() }));
jest.mock('@/hooks/use-pull-refresh', () => ({
  usePullRefresh: () => ({ refreshing: mockRefreshing, onRefresh: jest.fn() }),
}));
jest.mock('@/features/feed/use-post-pages', () => ({
  usePostPages: () => ({
    data: { pages: [[]] },
    isLoading: false,
    isError: false,
    isFetching: mockFetching,
    refetch: mockRefetch,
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
  useNewPostsPill: () => ({ count: mockCount, clear: mockClear }),
}));
jest.mock('@/features/notifications/hooks', () => ({
  useHasNewNotifications: () => mockHasNew,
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
  beforeEach(() => {
    mockScrollToTop.mockClear();
    mockRefetch.mockClear();
    mockClear.mockClear();
    mockCount = 0;
    mockFocused = true;
    mockFetching = false;
    mockRefreshing = false;
    mockTabPress = undefined;
    mockHasNew = false;
    mockPush.mockClear();
  });

  it('hands its own list ref to useScrollToTop', async () => {
    await render(<FeedScreen />);
    const ref = mockScrollToTop.mock.calls[0]![0] as { current: { scrollToOffset: unknown } };
    expect(typeof ref.current.scrollToOffset).toBe('function');
  });

  it('clears the pill and refetches when the active tab is tapped with new posts waiting', async () => {
    mockCount = 2;
    await render(<FeedScreen />);
    mockTabPress!();
    expect(mockClear).toHaveBeenCalledTimes(1);
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it('does not refetch on a tab tap when no new posts wait', async () => {
    await render(<FeedScreen />);
    mockTabPress!();
    expect(mockClear).not.toHaveBeenCalled();
    expect(mockRefetch).not.toHaveBeenCalled();
  });

  it('does nothing on a tap that switches tab', async () => {
    mockCount = 2;
    mockFocused = false;
    await render(<FeedScreen />);
    mockTabPress!();
    expect(mockClear).not.toHaveBeenCalled();
    expect(mockRefetch).not.toHaveBeenCalled();
  });

  it.each([
    ['a fetch', true, false],
    ['a pull refresh', false, true],
  ])('clears the pill but does not refetch while %s runs', async (_name, fetching, refreshing) => {
    mockCount = 2;
    mockFetching = fetching;
    mockRefreshing = refreshing;
    await render(<FeedScreen />);
    mockTabPress!();
    expect(mockClear).toHaveBeenCalledTimes(1);
    expect(mockRefetch).not.toHaveBeenCalled();
  });

  it('centers the spinner while older posts load', async () => {
    const screen = await render(<FeedScreen />);
    const spinner = screen.getByLabelText('Laddar fler inlägg');
    expect(StyleSheet.flatten(spinner.props.style).alignSelf).toBe('center');
  });

  it('has a bell without a dot when nothing is new, that opens the list', async () => {
    const screen = await render(<FeedScreen />);
    expect(screen.queryByTestId('icon-button-dot')).toBeNull();
    fireEvent.press(screen.getByLabelText('Aviseringar'));
    expect(mockPush).toHaveBeenCalledWith('/notifications');
  });

  it('puts a dot on the bell, and says so, when something is new', async () => {
    mockHasNew = true;
    const screen = await render(<FeedScreen />);
    expect(screen.getByTestId('icon-button-dot')).toBeTruthy();
    expect(screen.getByLabelText('Aviseringar, något nytt')).toBeTruthy();
  });
});
