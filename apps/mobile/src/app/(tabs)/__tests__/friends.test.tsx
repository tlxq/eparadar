import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
const mockPush = jest.fn();
const mockScrollToTop = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (href: string) => mockPush(href) },
  useScrollToTop: (ref: unknown) => mockScrollToTop(ref),
}));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/hooks/use-tab-bar-inset', () => ({
  useTabContentStyle: () => ({}),
  useTabBarInset: () => 0,
}));
jest.mock('@/hooks/use-query-error-toast', () => ({ useQueryErrorToast: jest.fn() }));
jest.mock('@/hooks/use-pull-refresh', () => ({
  usePullRefresh: () => ({ refreshing: false, onRefresh: jest.fn() }),
}));
const mockShare = jest.fn();
jest.mock('@/lib/platform', () => ({ ON_WEB: false }));
jest.mock('@/features/friends/polare-link', () => ({
  sharePolareLink: (username: string) => mockShare(username),
}));
let mockUsername: string | undefined = 'kim_t';
jest.mock('@/hooks/use-profile', () => ({
  useProfile: () => ({ data: mockUsername ? { username: mockUsername } : undefined }),
}));
jest.mock('@/store/pending-removals', () => ({
  useWithoutPendingRemovals: (data: unknown) => data,
}));

const mockRefetchRequests = jest.fn();
let mockRequests: { data: unknown; isError: boolean } = { data: undefined, isError: true };
let mockOutgoing: unknown[] = [];
jest.mock('@/features/friends/hooks', () => ({
  useFriends: () => ({
    data: [],
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  }),
  useFriendRequests: () => ({
    ...mockRequests,
    isLoading: false,
    refetch: mockRefetchRequests,
  }),
  useOutgoingRequests: () => ({ data: mockOutgoing }),
}));
jest.mock('@/features/friends/components/friend-rows', () => ({
  FriendRow: () => null,
  FriendsSkeleton: () => null,
  OutgoingRequestRow: () => null,
  RequestRow: () => null,
}));

jest.mock('@/features/friends/components/suggested-polare', () => ({
  SuggestedPolare: () => null,
}));

import FriendsScreen from '@/app/(tabs)/friends';

describe('FriendsScreen', () => {
  beforeEach(() => {
    mockRequests = { data: undefined, isError: true };
    mockOutgoing = [];
    mockUsername = 'kim_t';
  });

  it('hands its own list ref to useScrollToTop', async () => {
    mockScrollToTop.mockClear();
    await render(<FriendsScreen />);
    const ref = mockScrollToTop.mock.calls[0]![0] as { current: { scrollToOffset: unknown } };
    expect(typeof ref.current.scrollToOffset).toBe('function');
  });

  it('says the requests could not load and retries', async () => {
    const screen = await render(<FriendsScreen />);
    expect(
      screen.getByText('Kunde inte ladda förfrågningarna. Kolla nätet och testa igen.'),
    ).toBeTruthy();
    await fireEvent.press(screen.getByText('Testa igen'));
    expect(mockRefetchRequests).toHaveBeenCalled();
  });

  it('has one main button and a quiet link to share your polare link when empty', async () => {
    mockRequests = { data: [], isError: false };
    const screen = await render(<FriendsScreen />);
    await fireEvent.press(screen.getAllByLabelText('Lägg till polare')[1]);
    expect(mockPush).toHaveBeenCalledWith('/friends/add');
    expect(screen.getByLabelText('Dela min länk').props.accessibilityRole).toBe('link');
    await fireEvent.press(screen.getByLabelText('Dela min länk'));
    expect(mockShare).toHaveBeenCalledWith('kim_t');
  });

  it('hides the share link until your own username is known', async () => {
    mockRequests = { data: [], isError: false };
    mockUsername = undefined;
    const screen = await render(<FriendsScreen />);
    expect(screen.queryByLabelText('Dela min länk')).toBeNull();
  });

  it('says there are no polare only when nothing is waiting', async () => {
    mockRequests = { data: [], isError: false };
    const empty = await render(<FriendsScreen />);
    expect(empty.getByText('Inga polare än')).toBeTruthy();
    empty.unmount();

    mockRequests = { data: [{ id: 'r1' }], isError: false };
    const incoming = await render(<FriendsScreen />);
    expect(incoming.queryByText('Inga polare än')).toBeNull();
    incoming.unmount();

    mockRequests = { data: [], isError: false };
    mockOutgoing = [{ id: 'o1' }];
    const outgoing = await render(<FriendsScreen />);
    expect(outgoing.queryByText('Inga polare än')).toBeNull();
  });
});
