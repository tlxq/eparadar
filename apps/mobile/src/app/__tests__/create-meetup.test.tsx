import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

import CreateMeetupScreen from '@/app/meetups/create';
import { useToastStore } from '@/store/toast';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  useLocalSearchParams: () => mockParams,
  useNavigation: () => ({ dispatch: jest.fn() }),
}));
jest.mock('expo-router/react-navigation', () => ({
  usePreventRemove: jest.fn(),
  HeaderHeightContext: require('react').createContext(undefined),
}));

jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'user-1' }));

const mockMutate = jest.fn();
let mockParams: Record<string, string> = {};

jest.mock('@/features/meetups/hooks', () => ({
  useCreateMeetup: () => ({ mutateAsync: mockMutate, isPending: false }),
}));

describe('CreateMeetupScreen', () => {
  beforeEach(() => {
    mockMutate.mockClear();
    mockParams = {};
    useToastStore.setState({ toast: null });
  });

  it('tells the user when no place is chosen instead of doing nothing', async () => {
    const { getByRole, getByLabelText } = await render(<CreateMeetupScreen />);
    await fireEvent.changeText(getByLabelText('Namn på träffen'), 'Bilträff');
    await fireEvent.press(getByRole('button', { name: 'Skapa träff' }));
    expect(mockMutate).not.toHaveBeenCalled();
    expect(useToastStore.getState().toast?.message).toBe(
      'Välj var träffen ska vara på kartan först.',
    );
  });

  it('starts with the kind picked in Sätt ut', async () => {
    mockParams = { lat: '59', lng: '18', vibe: 'hang' };
    const { getByRole, getByLabelText } = await render(<CreateMeetupScreen />);
    await fireEvent.changeText(getByLabelText('Namn på träffen'), 'Bilträff');
    await fireEvent.press(getByRole('button', { name: 'Skapa träff' }));
    expect(mockMutate).toHaveBeenCalledWith(expect.objectContaining({ vibe: 'hang' }));
  });
});
