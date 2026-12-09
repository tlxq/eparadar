import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockReplace = jest.fn();
const mockDismissAll = jest.fn();
const mockSignOut = jest.fn(async () => undefined);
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
jest.mock('@/features/auth/api', () => ({ signOut: () => mockSignOut() }));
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

describe('age refused screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession = null;
  });

  it('clears the stack and goes to the start page so the person can start over', async () => {
    const screen = await render(<AgeRefusedScreen />);
    await fireEvent.press(screen.getByText('Till start'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(auth)/start'));
    expect(mockDismissAll).toHaveBeenCalled();
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('signs a signed-in user out first', async () => {
    mockSession = { user: { id: 'u' } };
    const screen = await render(<AgeRefusedScreen />);
    await fireEvent.press(screen.getByText('Till start'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(auth)/start'));
    expect(mockSignOut).toHaveBeenCalled();
  });
});
