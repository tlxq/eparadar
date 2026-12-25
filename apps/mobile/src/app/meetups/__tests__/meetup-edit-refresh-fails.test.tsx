import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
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
jest.mock('expo-router/react-navigation', () => ({
  usePreventRemove: () => undefined,
  HeaderHeightContext: require('react').createContext(undefined),
}));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));

const mockFetch = jest.fn<(id: string, me: string) => Promise<unknown>>();
jest.mock('@/features/meetups/api', () => ({
  ...jest.requireActual<object>('@/features/meetups/api'),
  fetchMeetupDetail: (id: string, me: string) => mockFetch(id, me),
}));

import { createTestQueryClient } from '@/test-utils/query-client';
import EditMeetupScreen from '@/app/meetups/edit';

const detail = {
  id: 'm1',
  title: 'Häng vid macken',
  vibe: 'cruising',
  description: null,
  starts_at: '2030-01-01T18:00:00Z',
};

describe('edit meetup when a background refresh fails', () => {
  it('keeps the form and what was typed', async () => {
    const client = createTestQueryClient();
    mockFetch.mockResolvedValue(detail);
    const screen = await render(
      <QueryClientProvider client={client}>
        <EditMeetupScreen />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(screen.getByDisplayValue('Häng vid macken')).toBeTruthy());
    await fireEvent.changeText(screen.getByDisplayValue('Häng vid macken'), 'Nytt namn');

    mockFetch.mockRejectedValue(new Error('offline'));
    await act(async () => {
      await client.refetchQueries();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(screen.getByDisplayValue('Nytt namn')).toBeTruthy();
    expect(screen.queryByText('Testa igen')).toBeNull();
  });
});
