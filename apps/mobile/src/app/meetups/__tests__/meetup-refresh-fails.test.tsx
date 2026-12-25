import { describe, expect, it, jest } from '@jest/globals';
import { act, render, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn(), back: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'm1' }),
}));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/features/map/use-last-known-position', () => ({ useLastKnownPosition: () => null }));
jest.mock('@/features/moderation/use-moderation-items', () => ({
  useModerationItems: () => () => [],
}));
jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: async () => ({ status: 'denied' }),
  requestForegroundPermissionsAsync: async () => ({ status: 'denied' }),
}));
jest.mock('@/hooks/use-realtime-table', () => ({ useRealtimeTable: () => undefined }));

const mockFetch = jest.fn<(id: string, me: string) => Promise<unknown>>();
jest.mock('@/features/meetups/api', () => ({
  ...jest.requireActual<object>('@/features/meetups/api'),
  fetchMeetupDetail: (id: string, me: string) => mockFetch(id, me),
}));

import { createTestQueryClient } from '@/test-utils/query-client';
import MeetupScreen from '@/app/meetups/[id]';

const detail = {
  id: 'm1',
  title: 'Häng vid macken',
  vibe: 'cruising',
  description: null,
  starts_at: '2030-01-01T18:00:00Z',
  lat: 59,
  lng: 18,
  creator_id: 'someone',
  creator: { id: 'someone', display_name: 'Ella', avatar_url: null },
  isInterested: false,
  here_now_count: 0,
  hereNow: [],
  interested: [],
  invitedIds: [],
  myInvite: null,
};

describe('meetup detail when a refresh fails', () => {
  it('keeps showing the häng that is already on screen', async () => {
    const client = createTestQueryClient();
    mockFetch.mockResolvedValue(detail);
    const screen = await render(
      <QueryClientProvider client={client}>
        <MeetupScreen />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(screen.getAllByText('Häng vid macken').length).toBeGreaterThan(0));

    mockFetch.mockRejectedValue(new Error('offline'));
    await act(async () => {
      await client.refetchQueries();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(screen.getAllByText('Häng vid macken').length).toBeGreaterThan(0);
    expect(screen.queryByText('Testa igen')).toBeNull();
  });
});
