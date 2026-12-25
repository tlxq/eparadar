import { describe, expect, it, jest } from '@jest/globals';
import { render, waitFor } from '@testing-library/react-native';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn(), back: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'gone' }),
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

import { QueryWrapper } from '@/test-utils/query-client';
import MeetupScreen from '@/app/meetups/[id]';

describe('meetup detail when the häng is gone', () => {
  it('says so calmly, with no retry', async () => {
    mockFetch.mockResolvedValue(null);
    const screen = await render(<MeetupScreen />, { wrapper: QueryWrapper });
    await waitFor(() => expect(screen.getByText('Hänget finns inte längre')).toBeTruthy());
    expect(screen.queryByText('Testa igen')).toBeNull();
  });

  it('still offers a retry when loading fails', async () => {
    mockFetch.mockRejectedValue(new Error('offline'));
    const screen = await render(<MeetupScreen />, { wrapper: QueryWrapper });
    await waitFor(() => expect(screen.getByText('Testa igen')).toBeTruthy());
  });
});
