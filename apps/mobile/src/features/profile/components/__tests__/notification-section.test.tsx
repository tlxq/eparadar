import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import * as Notifications from 'expo-notifications';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'user-1' }));
jest.mock('@/features/profile/notification-settings', () => ({
  useNotificationSettings: () => ({
    data: { messages: true, friend_requests: false, meets: true, comments: true },
    isPending: false,
    isError: false,
    refetch: jest.fn(),
  }),
  useSetNotificationSetting: () => ({ mutate: jest.fn() }),
}));
const mockRequest = jest.fn(async (_userId: string) => {});
jest.mock('@/lib/push-notifications', () => ({
  requestPushPermission: (userId: string) => mockRequest(userId),
}));
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(),
}));

import { NotificationSection } from '@/features/profile/components/notification-section';

const getPermissions = Notifications.getPermissionsAsync as unknown as jest.Mock<
  () => Promise<{ status: string; canAskAgain: boolean }>
>;

describe('NotificationSection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows enabled switches and no row when the phone allows notifications', async () => {
    getPermissions.mockResolvedValue({ status: 'granted', canAskAgain: true });
    const screen = await render(<NotificationSection />);
    await waitFor(() => expect(getPermissions).toHaveBeenCalled());
    expect(screen.queryByText('Aviseringar är av på telefonen')).toBeNull();
    expect(screen.getByTestId('notify-messages').props.disabled).toBeFalsy();
  });

  it('shows the row and disables the switches when denied', async () => {
    getPermissions.mockResolvedValue({ status: 'denied', canAskAgain: true });
    const screen = await render(<NotificationSection />);
    expect(await screen.findByText('Aviseringar är av på telefonen')).toBeTruthy();
    for (const kind of ['messages', 'friend_requests', 'meets', 'comments']) {
      expect(screen.getByTestId(`notify-${kind}`).props.disabled).toBe(true);
    }
  });

  it('asks for permission when the phone can still ask', async () => {
    getPermissions.mockResolvedValue({ status: 'undetermined', canAskAgain: true });
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    const screen = await render(<NotificationSection />);
    fireEvent.press(await screen.findByText('Slå på'));
    await waitFor(() => expect(mockRequest).toHaveBeenCalledWith('user-1'));
    expect(openSettings).not.toHaveBeenCalled();
  });

  it('opens the phone settings when it cannot ask again', async () => {
    getPermissions.mockResolvedValue({ status: 'denied', canAskAgain: false });
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    const screen = await render(<NotificationSection />);
    fireEvent.press(await screen.findByText('Slå på'));
    await waitFor(() => expect(openSettings).toHaveBeenCalled());
    expect(mockRequest).not.toHaveBeenCalled();
  });
});
