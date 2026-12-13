import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { BackHandler, Linking } from 'react-native';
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
  useProfile: () => ({ data: mockProfile }),
  useMyCars: () => ({ data: mockCars }),
}));

let mockCars: { id: string }[] = [];

let mockProfile = { id: 'user-1', display_name: 'Kim Testsson', username: 'kim_t' };
const mockSetName = jest.fn<(userId: string, input: object) => Promise<void>>();
const mockAvailable = jest.fn<(username: string) => Promise<boolean | null>>();
const mockCompleteOnboarding = jest.fn<(userId: string) => Promise<void>>();
jest.mock('@/features/profile/api', () => ({
  completeOnboarding: (userId: string) => mockCompleteOnboarding(userId),
  setNameAndUsername: (userId: string, input: object) => mockSetName(userId, input),
  isUsernameAvailable: (username: string) => mockAvailable(username),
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
  jest.fn<(userId: string, options: { explained?: boolean }) => Promise<EnableResult>>();
jest.mock('@/lib/location-sharing', () => ({
  enableLocationSharing: (userId: string, options: object) => mockEnable(userId, options),
  sharingStartedMessage: () => 'Du delar nu',
}));

import OnboardingScreen from '@/app/onboarding';
import { useToastStore } from '@/store/toast';
import { createTestQueryClient } from '@/test-utils/query-client';

async function renderNameStep() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <OnboardingScreen />
    </QueryClientProvider>,
  );
}

async function renderOnboarding() {
  const screen = await renderNameStep();
  await act(() => fireEvent.press(screen.getByText('Nästa')));
  await screen.findByText('Välkommen, Kim. Vem kör du med?');
  return screen;
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ toast: null });
  mockProfile = { id: 'user-1', display_name: 'Kim Testsson', username: 'kim_t' };
  mockCars = [];
  mockSetName.mockResolvedValue();
  mockAvailable.mockResolvedValue(true);
  mockCompleteOnboarding.mockResolvedValue();
  mockEnable.mockResolvedValue({ ok: true, background: false });
});

describe('OnboardingScreen', () => {
  it('asks name and username first and saves them', async () => {
    const screen = await renderNameStep();
    expect(screen.getByText('Vem är du?')).toBeTruthy();
    await act(() => fireEvent.changeText(screen.getByLabelText('Användarnamn'), ' Kim_T2 '));
    await act(() => fireEvent.press(screen.getByText('Nästa')));

    await screen.findByText('Välkommen, Kim. Vem kör du med?');
    expect(mockSetName).toHaveBeenCalledWith('user-1', {
      displayName: 'Kim Testsson',
      username: 'kim_t2',
    });
  });

  it('leaves the made-up name and username empty', async () => {
    mockProfile = { id: 'abcdef12-0000', display_name: 'Ny användare', username: 'user_abcdef12' };
    const screen = await renderNameStep();
    expect(screen.getByLabelText('Visningsnamn').props.value).toBe('');
    expect(screen.getByLabelText('Användarnamn').props.value).toBe('');
  });

  it('says when the username is taken while typing', async () => {
    mockAvailable.mockResolvedValue(false);
    const screen = await renderNameStep();
    await act(() => fireEvent.changeText(screen.getByLabelText('Användarnamn'), 'kim_x'));

    expect(await screen.findByText('Användarnamnet är upptaget. Testa ett annat.')).toBeTruthy();
    expect(mockAvailable).toHaveBeenCalledWith('kim_x');
  });

  it('says the username is taken when saving loses the race', async () => {
    mockSetName.mockRejectedValue(Object.assign(new Error('dup'), { code: '23505' }));
    const screen = await renderNameStep();
    await act(() => fireEvent.press(screen.getByText('Nästa')));

    expect(await screen.findByText('Användarnamnet är upptaget. Testa ett annat.')).toBeTruthy();
    expect(screen.queryByText('Välkommen, Kim. Vem kör du med?')).toBeNull();
  });

  it('greets by first name and shows the code with a way to scan', async () => {
    const screen = await renderOnboarding();

    expect(screen.getByText('QR')).toBeTruthy();
    await act(() => fireEvent.press(screen.getByText('Skanna kod')));
    expect(mockPush).toHaveBeenCalledWith('/friends/scan');
  });

  it('shares the exact location and lands on the map', async () => {
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Nästa')));
    await act(() => fireEvent.press(screen.getByText('Dela med polare')));
    await screen.findByText('Din bil');
    expect(mockEnable).toHaveBeenCalledWith('user-1', { explained: true });
    expect(mockCompleteOnboarding).not.toHaveBeenCalled();

    await act(() => fireEvent.press(screen.getByText('Hoppa över')));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/karta'));
    expect(mockCompleteOnboarding).toHaveBeenCalledWith('user-1');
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

  it('tells a denied user they are hidden and offers the system settings', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    mockEnable.mockResolvedValue({ ok: false, cancelled: false });
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Nästa')));
    await act(() => fireEvent.press(screen.getByText('Dela med polare')));

    const toast = useToastStore.getState().toast;
    expect(toast?.message).toBe('Du är gömd. Slå på Dela min plats i Inställningar.');
    expect(toast?.action?.label).toBe('Öppna inställningar');
    toast?.action?.onPress();
    expect(openSettings).toHaveBeenCalled();
  });

  it('skips sharing and the car and still finishes on the map', async () => {
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Nästa')));
    await act(() => fireEvent.press(screen.getByText('Hoppa över')));
    await screen.findByText('Din bil');
    await act(() => fireEvent.press(screen.getByText('Hoppa över')));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/karta'));
    expect(mockEnable).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('opens the car form from the car step', async () => {
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Nästa')));
    await act(() => fireEvent.press(screen.getByText('Hoppa över')));
    await act(() => fireEvent.press(screen.getByText('Lägg till bil')));

    expect(mockPush).toHaveBeenCalledWith('/cars/new');
    expect(mockCompleteOnboarding).not.toHaveBeenCalled();
  });

  it('offers Klar once a car is saved', async () => {
    mockCars = [{ id: 'car-1' }];
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Nästa')));
    await act(() => fireEvent.press(screen.getByText('Hoppa över')));
    expect(screen.queryByText('Lägg till bil')).toBeNull();
    await act(() => fireEvent.press(screen.getByText('Klar')));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/karta'));
  });

  it('only retries finishing after sharing worked once', async () => {
    mockCompleteOnboarding.mockRejectedValueOnce(new Error('nät'));
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Nästa')));
    await act(() => fireEvent.press(screen.getByText('Dela med polare')));
    await screen.findByText('Din bil');
    await act(() => fireEvent.press(screen.getByText('Hoppa över')));
    await waitFor(() => expect(mockCompleteOnboarding).toHaveBeenCalledTimes(1));
    expect(mockReplace).not.toHaveBeenCalled();

    await act(() => fireEvent.press(screen.getByText('Hoppa över')));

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
