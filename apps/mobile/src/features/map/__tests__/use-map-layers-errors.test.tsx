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

type Layer = 'friends' | 'me' | 'spots';
const failed = (): Query => ({ data: undefined, isError: true, refetch: jest.fn() });

function setup(failing: Layer[] = [], overrides: Partial<Record<Layer, Query>> = {}) {
  const pick = (layer: Layer) => overrides[layer] ?? (failing.includes(layer) ? failed() : ok());
  mockFriends = pick('friends');
  mockMe = pick('me');
  mockMeetups = ok();
  mockPosts = ok();
  const spots = pick('spots');
  mockByKey = { [HEAT]: ok(), [SPOTS]: spots, [PHOTOS]: ok() };
  return { spots, hook: renderHook(() => useMapLayers()) };
}

describe('useMapLayers load errors', () => {
  it('reports no failure when every layer loads', async () => {
    const { hook } = setup();
    expect((await hook).result.current.loadFailed).toBe(false);
  });

  it('reports one failure for several failing layers and retries only those', async () => {
    const { hook, spots } = setup(['friends', 'spots']);
    const { result } = await hook;
    expect(result.current.loadFailed).toBe(true);
    result.current.retryFailed();
    expect(mockFriends.refetch).toHaveBeenCalledTimes(1);
    expect(spots.refetch).toHaveBeenCalledTimes(1);
    expect(mockMe.refetch).not.toHaveBeenCalled();
    expect(mockMeetups.refetch).not.toHaveBeenCalled();
  });

  it('does not report a failure when a refetch failed but old data is on screen', async () => {
    const { hook } = setup([], {
      friends: {
        data: [
          {
            user_id: 'kim',
            lat: 1,
            lng: 2,
            updated_at: '2026-12-09T12:00:00Z',
            profile: { display_name: 'Kim', avatar_url: null },
          },
        ],
        isError: true,
        refetch: jest.fn(),
      },
    });
    expect((await hook).result.current.loadFailed).toBe(false);
  });

  it('treats a null location as loaded data', async () => {
    const { hook } = setup([], { me: { data: null, isError: true, refetch: jest.fn() } });
    expect((await hook).result.current.loadFailed).toBe(false);
  });
});
