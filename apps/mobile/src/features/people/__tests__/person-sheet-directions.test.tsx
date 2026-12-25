import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { PersonSheetHost } from '@/features/people/person-sheet';
import { QueryWrapper } from '@/test-utils/query-client';
import { usePersonSheetStore } from '@/store/person-sheet';
import { useToastStore } from '@/store/toast';

type Loc = {
  user_id: string;
  lat: number;
  lng: number;
  sharing_enabled: boolean;
  hidden_until: string | null;
};

let mockShown: Loc | null = null;
let mockNewest: Loc[] = [];

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: { children: unknown }) => children,
}));
jest.mock('expo-router', () => ({ router: { navigate: jest.fn(), push: jest.fn() } }));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/hooks/use-profile', () => ({
  usePersonProfile: () => ({
    data: { id: 'f1', display_name: 'Ella', username: 'ella', avatar_url: null, bio: null },
  }),
}));
jest.mock('@/features/friends/hooks', () => ({
  useAcceptFriendRequest: () => ({ mutate: jest.fn() }),
  useDeclineFriendRequest: () => ({ mutate: jest.fn() }),
  useFriendRequests: () => ({ data: [] }),
  useOutgoingRequests: () => ({ data: [] }),
  useSendFriendRequest: () => ({ mutate: jest.fn() }),
}));
jest.mock('@/features/chat/use-start-chat', () => ({
  useStartChat: () => ({ startChat: jest.fn(), busy: false }),
}));
jest.mock('@/features/profile/hooks', () => ({
  useIsFriend: () => ({ isFriend: true }),
  usePersonCars: () => ({ data: [] }),
}));
jest.mock('@/features/moderation/use-moderation-items', () => ({
  useModerationItems: () => () => [],
}));
jest.mock('@/features/map/hooks', () => ({
  useFriendLocations: () => ({ data: mockShown ? [mockShown] : [] }),
}));
jest.mock('@/features/map/api', () => ({
  fetchFriendLocations: () => Promise.resolve(mockNewest),
  fetchSpots: jest.fn(),
}));
jest.mock('@/features/meetups/api', () => ({ fetchMeetupDetail: jest.fn() }));

const visible: Loc = {
  user_id: 'f1',
  lat: 59.3,
  lng: 18.1,
  sharing_enabled: true,
  hidden_until: null,
};

async function open() {
  usePersonSheetStore.setState({ userId: 'f1', fromMap: false });
  return render(<PersonSheetHost />, { wrapper: QueryWrapper });
}

afterEach(() => {
  jest.restoreAllMocks();
  jest.mocked(Linking.openURL).mockReset();
});

beforeEach(() => {
  mockShown = visible;
  mockNewest = [visible];
  useToastStore.setState({ toast: null });
  jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
});

describe('Visa vägen in the person sheet', () => {
  it('is shown for a friend you can see', async () => {
    await open();
    expect(screen.getByLabelText('Visa vägen')).toBeTruthy();
    expect(screen.getByText('Öppnar din kartapp')).toBeTruthy();
  });

  it('is hidden when the friend is not visible', async () => {
    mockShown = null;
    await open();
    expect(screen.queryByLabelText('Visa vägen')).toBeNull();
  });

  it('is hidden when the friend is in Spökläge', async () => {
    mockShown = { ...visible, hidden_until: new Date(Date.now() + 3600_000).toISOString() };
    await open();
    expect(screen.queryByLabelText('Visa vägen')).toBeNull();
  });

  it('opens the maps app from the newest position', async () => {
    mockNewest = [{ ...visible, lat: 60, lng: 19 }];
    await open();
    await fireEvent.press(screen.getByLabelText('Visa vägen'));
    await waitFor(() => expect(Linking.openURL).toHaveBeenCalledTimes(1));
    expect(String((Linking.openURL as jest.Mock).mock.calls[0][0])).toContain(
      '60.000000,19.000000',
    );
  });

  it('opens nothing when the friend went into Spökläge after the sheet opened', async () => {
    await open();
    mockNewest = [{ ...visible, hidden_until: new Date(Date.now() + 3600_000).toISOString() }];
    await fireEvent.press(screen.getByLabelText('Visa vägen'));
    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe('Platsen syns inte längre.'),
    );
    expect(Linking.openURL).not.toHaveBeenCalled();
  });

  it('opens nothing when the newest row says sharing is off', async () => {
    await open();
    mockNewest = [{ ...visible, sharing_enabled: false }];
    await fireEvent.press(screen.getByLabelText('Visa vägen'));
    await waitFor(() => expect(useToastStore.getState().toast).not.toBeNull());
    expect(Linking.openURL).not.toHaveBeenCalled();
  });

  it('opens nothing when the friend stopped sharing', async () => {
    await open();
    mockNewest = [];
    await fireEvent.press(screen.getByLabelText('Visa vägen'));
    await waitFor(() => expect(useToastStore.getState().toast).not.toBeNull());
    expect(Linking.openURL).not.toHaveBeenCalled();
  });
});
