import { describe, expect, it, jest } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';

type Query = { data?: unknown; isError: boolean; refetch: jest.Mock };

const HEAT = 'eveningHeat';
const SPOTS = 'spots';
const PHOTOS = 'spotPhotoCounts';
const ok = (): Query => ({ data: [], isError: false, refetch: jest.fn() });
let mockFriends: Query;
let mockMeetups: Query;
let mockMe: Query;
let mockPosts: Query;
let mockByKey: Record<string, Query>;

jest.mock('@tanstack/react-query', () => ({
  useQuery: (options: { queryKey: readonly unknown[] }) => mockByKey[String(options.queryKey[0])],
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));
jest.mock('@/features/map/hooks', () => ({
  useFriendLocations: () => mockFriends,
  useMyLocation: () => mockMe,
}));
jest.mock('@/features/meetups/hooks', () => ({ useMeetups: () => mockMeetups }));
jest.mock('@/features/feed/hooks', () => ({ useMapPosts: () => mockPosts }));
jest.mock('@/features/map/use-device-position', () => ({
  useDevicePosition: () => ({
    position: null,
    motion: { moving: false, heading: null },
    access: 'granted',
    recheck: jest.fn(),
  }),
}));
jest.mock('@/hooks/use-profile', () => ({ useProfile: () => ({ data: null }) }));
jest.mock('@/hooks/use-realtime-table', () => ({ useRealtimeTable: jest.fn() }));
jest.mock('@/hooks/use-signed-url', () => ({ useSignedUrls: () => ({}) }));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/features/map/api', () => ({
  fetchEveningHeat: jest.fn(),
  fetchSpotPhotoCounts: jest.fn(),
  fetchSpots: jest.fn(),
}));

import { useMapLayers } from '@/features/map/use-map-layers';

function setup(failing: Partial<Record<'friends' | 'me' | 'spots', boolean>> = {}) {
  mockFriends = { ...ok(), isError: !!failing.friends };
  mockMe = { ...ok(), isError: !!failing.me };
  mockMeetups = ok();
  mockPosts = ok();
  const heat = ok();
  const spots = { ...ok(), isError: !!failing.spots };
  const photos = ok();
  mockByKey = { [HEAT]: heat, [SPOTS]: spots, [PHOTOS]: photos };
  return { spots, hook: renderHook(() => useMapLayers()) };
}

describe('useMapLayers load errors', () => {
  it('reports no failure when every layer loads', async () => {
    const { hook } = setup();
    expect((await hook).result.current.loadFailed).toBe(false);
  });

  it('reports one failure for several failing layers and retries only those', async () => {
    const { hook, spots } = setup({ friends: true, spots: true });
    const { result } = await hook;
    expect(result.current.loadFailed).toBe(true);
    result.current.retryFailed();
    expect(mockFriends.refetch).toHaveBeenCalledTimes(1);
    expect(spots.refetch).toHaveBeenCalledTimes(1);
    expect(mockMe.refetch).not.toHaveBeenCalled();
    expect(mockMeetups.refetch).not.toHaveBeenCalled();
  });
});
