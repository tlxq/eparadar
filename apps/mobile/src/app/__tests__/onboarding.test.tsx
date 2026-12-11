import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { BackHandler } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

jest.mock('@/components/auth-shell', () => ({
  AuthShell: ({
    title,
    top,
    children,
    footer,
  }: {
    title: string;
    top: unknown;
    children: unknown;
    footer: unknown;
  }) => {
    const { Text, View } = require('react-native');
    return (
      <View>
        {top}
        <Text>{title}</Text>
        {children}
        {footer}
      </View>
    );
  },
}));

const mockReplace = jest.fn();
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockReplace(...args),
    push: (...args: unknown[]) => mockPush(...args),
  },
}));

jest.mock('@/store/auth', () => ({
  useAuthStore: (selector: (state: { session: { user: { id: string } } }) => unknown) =>
    selector({ session: { user: { id: 'user-1' } } }),
}));

jest.mock('@/features/profile/hooks', () => ({
  useProfile: () => ({ data: { display_name: 'Kim Testsson' } }),
}));

const mockCompleteOnboarding = jest.fn<(userId: string) => Promise<void>>();
jest.mock('@/features/profile/api', () => ({
  completeOnboarding: (userId: string) => mockCompleteOnboarding(userId),
}));

jest.mock('@/features/friends/components/friend-code-card', () => ({
  useFriendCode: () => ({}),
  FriendCodeCard: () => {
    const { Text } = require('react-native');
    return <Text>QR</Text>;
  },
}));

type EnableResult = { ok: boolean; background?: boolean; cancelled?: boolean };
const mockEnable =
  jest.fn<
    (
      userId: string,
      options: { explained?: boolean; approximate?: boolean },
    ) => Promise<EnableResult>
  >();
jest.mock('@/lib/location-sharing', () => ({
  enableLocationSharing: (userId: string, options: object) => mockEnable(userId, options),
  sharingStartedMessage: () => 'Du delar nu',
}));

import OnboardingScreen from '@/app/onboarding';
import { useToastStore } from '@/store/toast';
import { createTestQueryClient } from '@/test-utils/query-client';

async function renderOnboarding() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <OnboardingScreen />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ toast: null });
  mockCompleteOnboarding.mockResolvedValue();
  mockEnable.mockResolvedValue({ ok: true, background: false });
});

describe('OnboardingScreen', () => {
  it('greets by first name and shows the code with a way to scan', async () => {
    const screen = await renderOnboarding();

    expect(screen.getByText('Välkommen, Kim. Vem kör du med?')).toBeTruthy();
    expect(screen.getByText('QR')).toBeTruthy();
    await act(() => fireEvent.press(screen.getByText('Skanna en kod')));
    expect(mockPush).toHaveBeenCalledWith('/friends/scan');
  });

  it('shares an approximate location by default and lands on the map', async () => {
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Nästa')));
    await act(() => fireEvent.press(screen.getByText('Dela med polare')));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/karta'));
    expect(mockEnable).toHaveBeenCalledWith('user-1', { explained: true, approximate: true });
    expect(mockCompleteOnboarding).toHaveBeenCalledWith('user-1');
  });

  it('shares the exact location when picked', async () => {
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Nästa')));
    await act(() => fireEvent.press(screen.getByText('Exakt plats')));
    await act(() => fireEvent.press(screen.getByText('Dela med polare')));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/karta'));
    expect(mockEnable).toHaveBeenCalledWith('user-1', { explained: true, approximate: false });
  });

  it('stays on the step when the duration choice is cancelled', async () => {
    mockEnable.mockResolvedValue({ ok: false, cancelled: true });
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Nästa')));
    await act(() => fireEvent.press(screen.getByText('Dela med polare')));

    await waitFor(() => expect(mockEnable).toHaveBeenCalled());
    expect(mockCompleteOnboarding).not.toHaveBeenCalled();
    expect(screen.getByText('Synas på kartan?')).toBeTruthy();
  });

  it('skips sharing and still finishes on the map', async () => {
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Nästa')));
    await act(() => fireEvent.press(screen.getByText('Hoppa över')));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/karta'));
    expect(mockEnable).not.toHaveBeenCalled();
  });

  it('only retries finishing after sharing worked once', async () => {
    mockCompleteOnboarding.mockRejectedValueOnce(new Error('nät'));
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Nästa')));
    await act(() => fireEvent.press(screen.getByText('Dela med polare')));
    await waitFor(() => expect(mockCompleteOnboarding).toHaveBeenCalledTimes(1));
    expect(mockReplace).not.toHaveBeenCalled();

    await act(() => fireEvent.press(screen.getByText('Dela med polare')));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/karta'));
    expect(mockEnable).toHaveBeenCalledTimes(1);
  });

  it('goes back to the first step on the Android back button', async () => {
    const listeners: (() => boolean)[] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      listeners.push(handler as () => boolean);
      return { remove: () => {} };
    });
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Nästa')));
    expect(screen.getByText('Synas på kartan?')).toBeTruthy();

    let handled = false;
    await act(() => {
      handled = listeners[listeners.length - 1]();
    });

    expect(handled).toBe(true);

    expect(screen.getByText('Välkommen, Kim. Vem kör du med?')).toBeTruthy();
  });
});
