import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

const mockBack = jest.fn();
let mockFriend = false;
let mockKnown = true;
let mockFriendsFailed = false;
const mockRefetchFriends = jest.fn();
let mockMutualError = false;
let mockProfile: unknown = null;
let mockCars: unknown[] | undefined;
let mockMutual: unknown[] | undefined;
const mockStatPresses: Record<string, boolean> = {};
const mockIdle = { data: undefined, isError: false, isSuccess: false, refetch: jest.fn() };

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-router', () => ({
  Redirect: () => null,
  router: { back: () => mockBack(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'gone' }),
}));
jest.mock('@/components/avatar', () => ({ Avatar: () => null }));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/hooks/use-profile', () => ({
  usePersonProfile: () => ({ ...mockIdle, isSuccess: true, data: mockProfile }),
}));
jest.mock('@/features/profile/hooks', () => ({
  useIsFriend: () => ({
    isFriend: mockFriend,
    isKnown: mockKnown,
    isFailed: mockFriendsFailed,
    refetch: () => mockRefetchFriends(),
  }),
  usePersonCars: () => ({ ...mockIdle, data: mockCars }),
  useMutualFriends: () => ({ ...mockIdle, data: mockMutual, isError: mockMutualError }),
  usePersonPostCount: () => ({ ...mockIdle, data: 0 }),
  usePersonPosts: () => ({ ...mockIdle, data: { pages: [] } }),
}));
jest.mock('@/features/friends/hooks', () => ({
  useOutgoingRequests: () => mockIdle,
  useSendFriendRequest: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('@/features/map/hooks', () => ({ useFriendLocations: () => mockIdle }));
jest.mock('@/features/profile/components/post-grid', () => ({
  PostGrid: () => null,
  PostGridSkeleton: () => null,
}));
jest.mock('@/features/profile/components/profile-parts', () => ({
  CarCard: () => null,
  Stat: ({ hint, onPress }: { hint: string; onPress?: () => void }) => {
    mockStatPresses[hint] = !!onPress;
    return null;
  },
}));
jest.mock('@/features/moderation/use-moderation-items', () => ({
  useModerationItems: () => () => [],
}));
jest.mock('@/features/chat/use-start-chat', () => ({
  useStartChat: () => ({ startChat: jest.fn(), busy: false }),
}));

import PersonScreen from '@/app/person/[id]';

describe('PersonScreen', () => {
  beforeEach(() => {
    mockFriend = false;
    mockKnown = true;
    mockFriendsFailed = false;
    mockMutualError = false;
    mockProfile = null;
  });

  it('offers a way back when the person does not exist', async () => {
    const screen = await render(<PersonScreen />);
    expect(screen.getByText('Profilen finns inte')).toBeTruthy();
    await fireEvent.press(screen.getByText('Tillbaka'));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  describe('as a friend', () => {
    const profile = { id: 'p', display_name: 'Kim', username: 'kim', avatar_url: null, bio: null };

    it('says so and tries again when the friend list can not be loaded', async () => {
      mockKnown = false;
      mockFriendsFailed = true;
      mockProfile = profile;
      const screen = await render(<PersonScreen />);
      await fireEvent.press(screen.getByText('Testa igen'));
      expect(screen.getByText(/Kunde inte ladda polarna/)).toBeTruthy();
      expect(mockRefetchFriends).toHaveBeenCalledTimes(1);
    });

    it('does not call a friend a stranger while the friend list is unknown', async () => {
      mockKnown = false;
      mockProfile = profile;
      const screen = await render(<PersonScreen />);
      expect(screen.queryByText('Ni är inte polare än')).toBeNull();
      expect(screen.getByLabelText('Lägg till polare').props.accessibilityState?.disabled).toBe(
        true,
      );
    });

    it('says the mutual friends could not load instead of waiting forever', async () => {
      mockFriend = true;
      mockProfile = profile;
      mockCars = [];
      mockMutual = undefined;
      mockMutualError = true;
      const screen = await render(<PersonScreen />);
      expect(
        screen.getByText('Kunde inte ladda gemensamma polare. Kolla nätet och testa igen.'),
      ).toBeTruthy();
    });

    it('hides loaded empty sections and their stat taps', async () => {
      mockFriend = true;
      mockProfile = profile;
      mockCars = [];
      mockMutual = [];
      const screen = await render(<PersonScreen />);
      expect(screen.queryByText('Bilar')).toBeNull();
      expect(screen.queryByText('Polare')).toBeNull();
      expect(screen.queryByText(/har inga bilar/)).toBeNull();
      expect(screen.queryByText(/Inga gemensamma polare/)).toBeNull();
      expect(mockStatPresses['Visar bilar']).toBe(false);
      expect(mockStatPresses['Visar gemensamma polare']).toBe(false);
    });

    it('keeps the sections while they load', async () => {
      mockFriend = true;
      mockProfile = profile;
      mockCars = undefined;
      mockMutual = undefined;
      await render(<PersonScreen />);
      expect(mockStatPresses['Visar bilar']).toBe(true);
      expect(mockStatPresses['Visar gemensamma polare']).toBe(true);
    });
  });
});
