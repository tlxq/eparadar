import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { View as MockView } from 'react-native';

import { QueryWrapper } from '@/test-utils/query-client';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
const mockParams: { group?: string } = {};
jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/components/form-screen', () => ({
  FormScreen: ({ children, footer }: { children: ReactNode; footer: ReactNode }) => (
    <>
      <MockView testID="content">{children}</MockView>
      <MockView testID="footer">{footer}</MockView>
    </>
  ),
}));
jest.mock('@/features/friends/hooks', () => ({
  useFriends: () => ({
    data: [
      { id: 'a', display_name: 'Alva', username: 'alva', avatar_url: null },
      { id: 'b', display_name: 'Bo', username: 'bo', avatar_url: null },
    ],
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  }),
}));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'user-1' }));
jest.mock('@/lib/push-notifications', () => ({ maybeRequestNotificationPermission: jest.fn() }));
jest.mock('@/features/chat/api', () => ({ createConversation: jest.fn() }));
jest.mock('@/features/friends/api', () => ({
  ...jest.requireActual<typeof import('@/features/friends/api')>('@/features/friends/api'),
  friendProfile: (friend: unknown) => friend,
}));

import { router } from 'expo-router';
import NewChatScreen from '@/app/chat/new';

const { createConversation } = jest.requireMock<{
  createConversation: jest.Mock<(input: unknown) => Promise<string>>;
}>('@/features/chat/api');

describe('NewChatScreen', () => {
  it('starts the chat when a friend is tapped, and opens group mode from the Ny grupp row', async () => {
    delete mockParams.group;
    createConversation.mockResolvedValue('conv-1');
    await render(
      <QueryWrapper>
        <NewChatScreen />
      </QueryWrapper>,
    );
    await fireEvent.press(screen.getByText('Ny grupp'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/chat/new', params: { group: '1' } });

    await fireEvent.press(screen.getByText('Alva'));
    expect(createConversation).toHaveBeenCalledWith({ otherUserIds: ['a'], groupName: null });
  });

  it('keeps the chosen chips and the group name in the footer, outside the list', async () => {
    mockParams.group = '1';
    await render(
      <QueryWrapper>
        <NewChatScreen />
      </QueryWrapper>,
    );
    const content = screen.getByTestId('content');
    const footer = screen.getByTestId('footer');
    expect(
      within(footer).getByRole('button', { name: 'Skapa grupp' }).props.accessibilityState,
    ).toMatchObject({ disabled: true });

    await fireEvent.press(screen.getByLabelText('Välj Alva'));
    await fireEvent.press(screen.getByLabelText('Välj Bo'));

    expect(within(footer).getByLabelText('Ta bort Alva')).toBeTruthy();
    expect(within(footer).getByLabelText('Ta bort Bo')).toBeTruthy();
    expect(within(footer).getByLabelText('Gruppnamn (valfritt)')).toBeTruthy();
    expect(within(content).queryByLabelText('Ta bort Alva')).toBeNull();
    expect(within(content).queryByLabelText('Gruppnamn (valfritt)')).toBeNull();
  });
});
