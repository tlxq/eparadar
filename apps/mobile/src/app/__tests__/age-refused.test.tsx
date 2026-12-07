import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockReplace = jest.fn();
const mockDismissAll = jest.fn();
let mockSession: unknown = null;

jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockReplace(...args),
    dismissAll: () => mockDismissAll(),
    canDismiss: () => true,
  },
}));
jest.mock('@/store/auth', () => ({
  useAuthStore: (selector: (state: { session: unknown }) => unknown) =>
    selector({ session: mockSession }),
}));
jest.mock('@/lib/api', () => ({ signOut: jest.fn() }));
jest.mock('@/components/auth-shell', () => {
  const { View } = require('react-native');
  return {
    AuthShell: ({ children, footer }: { children: unknown; footer: unknown }) => (
      <View>
        {children}
        {footer}
      </View>
    ),
  };
});

import AgeRefusedScreen from '@/app/age-refused';
import { deviceIsRefused, markDeviceRefused } from '@/lib/age-refusal';

describe('age refused screen', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockSession = null;
    await AsyncStorage.clear();
  });

  it('clears the stack before going to login so back does not return to the block', async () => {
    await markDeviceRefused({ final: true });
    const screen = await render(<AgeRefusedScreen />);
    await fireEvent.press(screen.getByText('Till inloggningen'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(auth)/login'));
    expect(mockDismissAll).toHaveBeenCalled();
    expect(screen.queryByText('Jag skrev fel datum')).toBeNull();
  });

  it('lets a mistyped date be corrected once', async () => {
    await markDeviceRefused();
    const screen = await render(<AgeRefusedScreen />);
    await fireEvent.press(await screen.findByText('Jag skrev fel datum'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(auth)/sign-up'));
    expect(await deviceIsRefused()).toBe(false);
  });

  it('offers no correction to a signed-in user', async () => {
    mockSession = { user: { id: 'u' } };
    await markDeviceRefused();
    const screen = await render(<AgeRefusedScreen />);
    await screen.findByText('Till inloggningen');
    expect(screen.queryByText('Jag skrev fel datum')).toBeNull();
  });
});
