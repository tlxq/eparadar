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

jest.mock('@/hooks/use-profile', () => ({
  useProfile: () => ({ data: mockProfile }),
}));

let mockProfile = { id: 'user-1', display_name: 'Kim Testsson', username: 'kim_t' };
const mockSetName = jest.fn<(userId: string, input: object) => Promise<void>>();
const mockAvailable = jest.fn<(username: string) => Promise<boolean | null>>();
const mockCompleteOnboarding = jest.fn<(userId: string) => Promise<void>>();
jest.mock('@/features/profile/api', () => ({
  completeOnboarding: (userId: string) => mockCompleteOnboarding(userId),
  setNameAndUsername: (userId: string, input: object) => mockSetName(userId, input),
  isUsernameAvailable: (username: string) => mockAvailable(username),
}));

jest.mock('@/features/friends/components/polare-link-card', () => ({
  PolareLinkCard: () => {
    const { Text } = require('react-native');
    return <Text>QR</Text>;
  },
}));

type EnableResult = { ok: boolean; cancelled?: boolean };
const mockEnable =
  jest.fn<(userId: string, options: { explained?: boolean }) => Promise<EnableResult>>();
jest.mock('@/features/map/location-sharing', () => ({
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
  await screen.findByText('Synas på kartan?');
  return screen;
}

async function renderFriendsStep() {
  const screen = await renderOnboarding();
  await act(() => fireEvent.press(screen.getByText('Hoppa över')));
  await screen.findByText('Välkommen, Kim. Vem kör du med?');
  return screen;
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ toast: null });
  mockProfile = { id: 'user-1', display_name: 'Kim Testsson', username: 'kim_t' };
  mockSetName.mockResolvedValue();
  mockAvailable.mockResolvedValue(true);
  mockCompleteOnboarding.mockResolvedValue();
  mockEnable.mockResolvedValue({ ok: true });
});

describe('OnboardingScreen', () => {
  it('asks name and username first and saves them', async () => {
    const screen = await renderNameStep();
    expect(screen.getByText('Vem är du?')).toBeTruthy();
    await act(() => fireEvent.changeText(screen.getByLabelText('Användarnamn'), ' Kim_T2 '));
    await act(() => fireEvent.press(screen.getByText('Nästa')));

    await screen.findByText('Synas på kartan?');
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

  it('says a username is free while typing', async () => {
    const screen = await renderNameStep();
    await act(() => fireEvent.changeText(screen.getByLabelText('Användarnamn'), 'kim_x'));

    expect(await screen.findByText('Ledigt. Går inte att ändra senare.')).toBeTruthy();
  });

  it('suggests a free username when taken and fills it in on tap', async () => {
    mockAvailable.mockImplementation(async (name: string) => name !== 'kim_x');
    const screen = await renderNameStep();
    await act(() => fireEvent.changeText(screen.getByLabelText('Användarnamn'), 'kim_x'));

    const suggestion = await screen.findByText(/^Använd kim_x\d\d$/);
    await act(() => fireEvent.press(suggestion));
    expect(screen.getByLabelText('Användarnamn').props.value).toMatch(/^kim_x\d\d$/);
  });

  it('says the username is taken when saving loses the race', async () => {
    mockSetName.mockRejectedValue(Object.assign(new Error('dup'), { code: '23505' }));
    const screen = await renderNameStep();
    await act(() => fireEvent.press(screen.getByText('Nästa')));

    expect(await screen.findByText('Användarnamnet är upptaget. Testa ett annat.')).toBeTruthy();
    expect(screen.queryByText('Synas på kartan?')).toBeNull();
  });

  it('greets by first name and shows the code with a way to scan', async () => {
    const screen = await renderFriendsStep();

    expect(screen.getByText('QR')).toBeTruthy();
    await act(() => fireEvent.press(screen.getByText('Skanna kod')));
    expect(mockPush).toHaveBeenCalledWith('/friends/scan');
  });

  it('shares the exact location, then asks for friends and lands on the map', async () => {
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Dela med polare')));
    await screen.findByText('Välkommen, Kim. Vem kör du med?');
    expect(mockEnable).toHaveBeenCalledWith('user-1', { explained: true });
    expect(mockCompleteOnboarding).not.toHaveBeenCalled();

    await act(() => fireEvent.press(screen.getByText('Klar')));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/karta'));
    expect(mockCompleteOnboarding).toHaveBeenCalledWith('user-1');
  });

  it('stays on the step when the duration choice is cancelled', async () => {
    mockEnable.mockResolvedValue({ ok: false, cancelled: true });
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Dela med polare')));

    await waitFor(() => expect(mockEnable).toHaveBeenCalled());
    expect(mockCompleteOnboarding).not.toHaveBeenCalled();
    expect(screen.getByText('Synas på kartan?')).toBeTruthy();
  });

  it('tells a denied user they are hidden and offers the system settings', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    mockEnable.mockResolvedValue({ ok: false, cancelled: false });
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Dela med polare')));

    const toast = useToastStore.getState().toast;
    expect(toast?.message).toBe('Du är gömd. Tryck på spöket på kartan för att synas.');
    expect(toast?.action?.label).toBe('Öppna inställningar');
    toast?.action?.onPress();
    expect(openSettings).toHaveBeenCalled();
    await screen.findByText('Välkommen, Kim. Vem kör du med?');
  });

  it('says who sees you, when it fades, how to hide and that skipping keeps you hidden', async () => {
    const screen = await renderOnboarding();
    expect(screen.getByText('Bara polare du har sagt ja till ser dig.')).toBeTruthy();
    expect(screen.getByText('Din plats försvinner från kartan klockan 05:00.')).toBeTruthy();
    expect(screen.getByText('Med spöket på kartan gömmer du dig.')).toBeTruthy();
    expect(
      screen.getByText('Hoppar du över är du gömd. Du kan synas senare med spöket.'),
    ).toBeTruthy();
    await act(() => fireEvent.press(screen.getByText('Hoppa över')));
    expect(useToastStore.getState().toast).toBeNull();
  });

  it('skips sharing and still finishes on the map without asking for a car', async () => {
    const screen = await renderFriendsStep();
    expect(screen.queryByText('Din bil')).toBeNull();
    await act(() => fireEvent.press(screen.getByText('Klar')));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/karta'));
    expect(mockEnable).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('only retries finishing after sharing worked once', async () => {
    mockCompleteOnboarding.mockRejectedValueOnce(new Error('nät'));
    const screen = await renderOnboarding();
    await act(() => fireEvent.press(screen.getByText('Dela med polare')));
    await screen.findByText('Välkommen, Kim. Vem kör du med?');
    await act(() => fireEvent.press(screen.getByText('Klar')));
    await waitFor(() => expect(mockCompleteOnboarding).toHaveBeenCalledTimes(1));
    expect(mockReplace).not.toHaveBeenCalled();

    await act(() => fireEvent.press(screen.getByText('Klar')));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/karta'));
    expect(mockEnable).toHaveBeenCalledTimes(1);
  });

  it('goes back step by step on the Android back button', async () => {
    const listeners: (() => boolean)[] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      listeners.push(handler as () => boolean);
      return { remove: () => {} };
    });
    const screen = await renderFriendsStep();

    let handled = false;
    await act(() => {
      handled = listeners[listeners.length - 1]();
    });

    expect(handled).toBe(true);
    expect(screen.getByText('Synas på kartan?')).toBeTruthy();
  });
});
