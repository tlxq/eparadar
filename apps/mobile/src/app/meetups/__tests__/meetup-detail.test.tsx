import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

const mockPush = jest.fn();
let mockStartsAt = '2030-01-01T18:00:00Z';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-router', () => ({
  router: {
    push: (href: unknown) => mockPush(href),
    navigate: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
    canDismiss: () => false,
    replace: jest.fn(),
  },
  useLocalSearchParams: () => ({ id: 'm1' }),
}));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/features/map/use-last-known-position', () => ({
  useLastKnownPosition: () => null,
}));
jest.mock('@/features/moderation/use-moderation-items', () => ({
  useModerationItems: () => () => [],
}));
jest.mock('@/features/meetups/share-meetup-sheet', () => ({ ShareMeetupSheet: () => null }));
jest.mock('@/features/meetups/hooks', () => ({
  useMeetupDetail: () => ({
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
    data: {
      id: 'm1',
      title: 'Häng vid macken',
      vibe: 'cruising',
      description: null,
      starts_at: mockStartsAt,
      lat: 59,
      lng: 18,
      creator_id: 'someone',
      creator: { id: 'someone', display_name: 'Ella', avatar_url: null },
      isInterested: false,
      here_now_count: 0,
      hereNow: [],
      interested: [{ id: 'p1', display_name: 'Jonas', avatar_url: null }],
    },
  }),
  useAutoCheckIn: () => undefined,
  useDeleteMeetup: () => ({ mutate: jest.fn(), isPending: false }),
  useToggleInterest: () => ({ mutate: jest.fn(), isPending: false }),
}));

import { QueryWrapper } from '@/test-utils/query-client';
import MeetupScreen from '@/app/meetups/[id]';
import { usePersonSheetStore } from '@/store/person-sheet';

describe('meetup detail people rows', () => {
  it('opens the profile page, not the person sheet', async () => {
    const screen = await render(<MeetupScreen />, { wrapper: QueryWrapper });
    await fireEvent.press(screen.getByLabelText('Visa Jonas'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/person/[id]', params: { id: 'p1' } });
    expect(usePersonSheetStore.getState().userId).toBeNull();
  });

  it('offers Jag vill med before the träff and Det var after it', async () => {
    const upcoming = await render(<MeetupScreen />, { wrapper: QueryWrapper });
    expect(upcoming.getByText('Jag vill med')).toBeTruthy();
    upcoming.unmount();
    mockStartsAt = '2020-01-01T18:00:00Z';
    const past = await render(<MeetupScreen />, { wrapper: QueryWrapper });
    expect(past.queryByText('Jag vill med')).toBeNull();
    expect(past.getByText('Det var')).toBeTruthy();
    mockStartsAt = '2030-01-01T18:00:00Z';
  });
});
