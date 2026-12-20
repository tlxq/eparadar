import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/hooks/use-tab-bar-inset', () => ({
  useTabContentStyle: () => ({}),
  useTabBarInset: () => 0,
}));
jest.mock('@/hooks/use-query-error-toast', () => ({ useQueryErrorToast: jest.fn() }));
jest.mock('@/hooks/use-pull-refresh', () => ({
  usePullRefresh: () => ({ refreshing: false, onRefresh: jest.fn() }),
}));
jest.mock('@/lib/invite', () => ({ inviteFriends: jest.fn() }));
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
  });

  it('says the requests could not load and retries', async () => {
    const screen = await render(<FriendsScreen />);
    expect(
      screen.getByText('Kunde inte ladda förfrågningarna. Kolla nätet och testa igen.'),
    ).toBeTruthy();
    await fireEvent.press(screen.getByText('Testa igen'));
    expect(mockRefetchRequests).toHaveBeenCalled();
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
