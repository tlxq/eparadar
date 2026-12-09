import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { View as MockView } from 'react-native';

import { QueryWrapper } from '@/test-utils/query-client';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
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

import NewChatScreen from '@/app/chat/new';

describe('NewChatScreen', () => {
  it('keeps the chosen chips and the group name in the footer, outside the list', async () => {
    await render(
      <QueryWrapper>
        <NewChatScreen />
      </QueryWrapper>,
    );
    const content = screen.getByTestId('content');
    const footer = screen.getByTestId('footer');
    expect(within(footer).queryByLabelText('Gruppnamn (valfritt)')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Välj Alva'));
    await fireEvent.press(screen.getByLabelText('Välj Bo'));

    expect(within(footer).getByLabelText('Ta bort Alva')).toBeTruthy();
    expect(within(footer).getByLabelText('Ta bort Bo')).toBeTruthy();
    expect(within(footer).getByLabelText('Gruppnamn (valfritt)')).toBeTruthy();
    expect(within(content).queryByLabelText('Ta bort Alva')).toBeNull();
    expect(within(content).queryByLabelText('Gruppnamn (valfritt)')).toBeNull();
  });
});
