import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';

import { createTestQueryClient } from '@/test-utils/query-client';
import { useConfirmStore } from '@/store/confirm';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
const mockScrollToTop = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useScrollToTop: (ref: unknown) => mockScrollToTop(ref),
}));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/hooks/use-tab-bar-inset', () => ({
  useTabContentStyle: () => ({}),
  useTabBarInset: () => 0,
}));
jest.mock('@/hooks/use-query-error-toast', () => ({ useQueryErrorToast: jest.fn() }));
jest.mock('@/hooks/use-pull-refresh', () => ({
  usePullRefresh: () => ({ refreshing: false, onRefresh: jest.fn() }),
}));
jest.mock('@/features/chat/hooks', () => ({
  useConversations: () => ({
    data: [
      { id: 'c1', name: 'Kartgänget', is_group: true, conversation_members: [], messages: [] },
      { id: 'c2', name: 'Saga Lind', is_group: false, conversation_members: [], messages: [] },
    ],
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  }),
}));
jest.mock('@/features/chat/api', () => ({
  markConversationRead: jest.fn(),
  clearConversation: jest.fn(),
  leaveConversation: jest.fn(),
}));
jest.mock('@/lib/chat-state', () => ({
  ...jest.requireActual<typeof import('@/lib/chat-state')>('@/lib/chat-state'),
  conversationTitle: (conversation: { name: string }) => conversation.name,
}));
jest.mock('@/components/conversation-avatar', () => ({ ConversationAvatar: () => null }));

import ChatListScreen from '@/app/(tabs)/chat';

Platform.OS = 'android';

describe('ChatListScreen scroll to top', () => {
  it('hands its own list ref to useScrollToTop', async () => {
    mockScrollToTop.mockClear();
    await render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ChatListScreen />
      </QueryClientProvider>,
    );
    const ref = mockScrollToTop.mock.calls[0]![0] as { current: { scrollToOffset: unknown } };
    expect(typeof ref.current.scrollToOffset).toBe('function');
  });
});

describe('ChatListScreen search', () => {
  it('clears the search from the no-match state and brings the list back', async () => {
    const screen = await render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ChatListScreen />
      </QueryClientProvider>,
    );
    const field = screen.getByLabelText('Sök i chattar');
    await fireEvent.changeText(field, 'zzz');
    expect(screen.getByText('Inga träffar')).toBeTruthy();
    expect(screen.queryByText('Kartgänget')).toBeNull();

    await fireEvent.press(screen.getByText('Rensa sökning'));
    expect(screen.getByLabelText('Sök i chattar').props.value).toBe('');
    expect(screen.getByText('Kartgänget')).toBeTruthy();
    expect(screen.queryByText('Inga träffar')).toBeNull();
  });
});

describe('ChatListScreen row menu', () => {
  function renderScreen() {
    return render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ChatListScreen />
      </QueryClientProvider>,
    );
  }

  it('offers to clear a one-to-one chat and asks first', async () => {
    const screen = await renderScreen();
    await fireEvent(screen.getByText('Saga Lind'), 'longPress');
    expect(screen.queryByLabelText('Lämna gruppen')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Radera chatten'));
    await waitFor(() => expect(useConfirmStore.getState().request).not.toBeNull());
    const request = useConfirmStore.getState().request;
    expect(request?.title).toBe('Radera chatten?');
    expect(request?.confirmLabel).toBe('Radera');
    expect(request?.destructive).toBe(true);
  });

  it('offers leaving, not clearing, for a group', async () => {
    const screen = await renderScreen();
    await fireEvent(screen.getByText('Kartgänget'), 'longPress');
    expect(screen.getByLabelText('Lämna gruppen')).toBeTruthy();
    expect(screen.queryByLabelText('Radera chatten')).toBeNull();
  });
});
