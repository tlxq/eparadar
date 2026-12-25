import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { View as MockView } from 'react-native';

import { QueryWrapper } from '@/test-utils/query-client';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
const mockRoute = { id: 'c1' };
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), dismissTo: jest.fn() },
  useLocalSearchParams: () => ({ id: mockRoute.id }),
}));
jest.mock('expo-router/react-navigation', () => ({
  useIsFocused: () => false,
  HeaderHeightContext: { Provider: MockView, Consumer: MockView, $$typeof: Symbol.for('x') },
}));
jest.mock('@/components/keyboard-avoider', () => ({
  KeyboardAvoider: ({ children }: { children: ReactNode }) => <MockView>{children}</MockView>,
}));
jest.mock('@/components/screen-header', () => ({ ScreenHeader: () => null }));
jest.mock('@/components/sheet', () => {
  const { useEffect, useRef } = jest.requireActual<typeof import('react')>('react');
  return {
    Sheet: ({
      visible,
      onClosed,
      children,
    }: {
      visible: boolean;
      onClosed?: () => void;
      children: ReactNode;
    }) => {
      const wasVisible = useRef(false);
      useEffect(() => {
        if (visible) wasVisible.current = true;
        else if (wasVisible.current) {
          wasVisible.current = false;
          onClosed?.();
        }
      });
      return visible ? <MockView>{children}</MockView> : null;
    },
  };
});
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/hooks/use-profile', () => ({
  useProfile: () => ({
    data: { username: 'me', display_name: 'Mio', avatar_url: null },
  }),
}));
jest.mock('@/features/moderation/use-moderation-items', () => ({
  useModerationItems: () => () => [],
  messageReportTarget: () => ({}),
}));
jest.mock('@/lib/typing', () => ({ sendTyping: jest.fn(), sendStoppedTyping: jest.fn() }));
jest.mock('@/lib/random-id', () => {
  let next = 0;
  return { randomId: () => `new-${++next}` };
});
jest.mock('@/lib/image-upload', () => ({ uploadChatImage: jest.fn() }));
jest.mock('@/lib/pick-image', () => ({ pickImage: jest.fn() }));

const mockRealtime: Record<string, (payload: unknown) => void> = {};
jest.mock('@/hooks/use-realtime-table', () => ({
  useRealtimeTable: (options: { channelName: string; onChange: (payload: unknown) => void }) => {
    mockRealtime[options.channelName.split(':')[0]] = options.onChange;
  },
}));

jest.mock('@/hooks/use-motion', () => ({
  useMotion: () => ({ reduced: true, spring: {} }),
}));
jest.mock('react-native-worklets', () => ({ scheduleOnRN: jest.fn() }));
jest.mock('react-native-reanimated', () => {
  const { Image, View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: { Image, View, createAnimatedComponent: <T,>(component: T) => component },
    Easing: {
      linear: (value: number) => value,
      bezierFn: () => Object.assign((value: number) => value, { __workletHash: 1 }),
    },
    isWorkletFunction: () => false,
    Extrapolation: { CLAMP: 'clamp' },
    interpolate: () => 0,
    useSharedValue: (value: unknown) => ({ value }),
    useAnimatedStyle: () => ({}),
    useAnimatedProps: () => ({}),
    withRepeat: (value: number) => value,
    withTiming: (value: number) => value,
    withSpring: (value: number) => value,
    cancelAnimation: () => {},
  };
});
jest.mock('react-native-gesture-handler', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const chain = (): unknown =>
    new Proxy(() => undefined, { get: () => chain, apply: () => chain() });
  return {
    Gesture: new Proxy({}, { get: () => chain }),
    GestureDetector: ({ children }: { children: ReactNode }) => children,
    GestureHandlerRootView: View,
  };
});

jest.mock('@/features/chat/api', () => ({
  ...jest.requireActual<typeof import('@/features/chat/api')>('@/features/chat/api'),
  fetchMessages: jest.fn(),
  fetchConversation: jest.fn(),
  fetchConversations: jest.fn(async () => []),
  sendMessage: jest.fn(),
  markConversationRead: jest.fn(async () => undefined),
  unsendMessage: jest.fn(),
}));

import ConversationScreen from '@/app/chat/[id]';
import { fetchConversation, fetchMessages, sendMessage, type Message } from '@/features/chat/api';
import { haptic } from '@/lib/haptics';
import { useToastStore } from '@/store/toast';

const mockFetchMessages = jest.mocked(fetchMessages);
const mockSend = jest.mocked(sendMessage);

const ella = { id: 'ella', username: 'ella', display_name: 'Ella', avatar_url: null };

function message(id: string, body: string, extra: Partial<Message> = {}): Message {
  return {
    id,
    conversation_id: 'c1',
    sender_id: 'ella',
    body,
    image_path: null,
    post_id: null,
    meetup_id: null,
    reply_to_id: null,
    created_at: `2027-01-18T10:0${id.length}:00Z`,
    sender: ella,
    reactions: [],
    ...extra,
  } as Message;
}

const original = message('m1', 'Ses vi vid macken?');

let stored: Message[] = [];

async function openChat(rows: Message[]) {
  stored = rows;
  mockFetchMessages.mockImplementation(async () => stored);
  const ui = await render(
    <QueryWrapper>
      <ConversationScreen />
    </QueryWrapper>,
  );
  await screen.findByText(rows[0].body);
  return ui;
}

async function replyToOriginal() {
  await fireEvent(screen.getByText('Ses vi vid macken?'), 'longPress');
  await fireEvent.press(await screen.findByLabelText('Svara'));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 300));
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockRoute.id = 'c1';
  useToastStore.getState().dismiss();
  jest.mocked(fetchConversation).mockResolvedValue({
    id: 'c1',
    is_group: false,
    name: null,
    conversation_members: [
      { user_id: 'me', last_read_at: null, role: 'member', profiles: null },
      { user_id: 'ella', last_read_at: null, role: 'member', profiles: ella },
    ],
  } as never);
  mockSend.mockImplementation(async (input) => {
    const target = stored.find((row) => row.id === input.replyToId);
    stored = [
      ...stored,
      message(input.id ?? 'sent', input.body, {
        sender_id: 'me',
        reply_to_id: target?.id ?? null,
        reply: target
          ? {
              id: target.id,
              body: target.body,
              sender_id: target.sender_id,
              image_path: null,
              post_id: null,
              meetup_id: null,
              sender: { display_name: 'Ella' },
            }
          : undefined,
      }),
    ];
  });
});

describe('replying in a chat', () => {
  it('shows who is being answered, sends the reply and shows the quote above it', async () => {
    await openChat([original]);
    await replyToOriginal();

    expect(screen.getByText('Svarar Ella')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Meddelande'), 'Ja, klockan fem');
    await fireEvent.press(screen.getByLabelText('Skicka'));

    expect(mockSend).toHaveBeenCalledWith(
      expect.objectContaining({ body: 'Ja, klockan fem', replyToId: 'm1' }),
    );
    expect(screen.getByLabelText('Svar till Ella: Ses vi vid macken?')).toBeTruthy();
    expect(screen.queryByText('Svarar Ella')).toBeNull();
  });

  it('drops the reply when it is cancelled', async () => {
    await openChat([original]);
    await replyToOriginal();
    await fireEvent.press(screen.getByLabelText('Avbryt svar'));
    expect(screen.queryByText('Svarar Ella')).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Meddelande'), 'Hej');
    await fireEvent.press(screen.getByLabelText('Skicka'));
    expect(mockSend).toHaveBeenCalledWith(expect.objectContaining({ replyToId: null }));
  });

  it('closes the reply bar and tells the writer when the original is unsent meanwhile', async () => {
    await openChat([original]);
    await replyToOriginal();
    expect(screen.getByText('Svarar Ella')).toBeTruthy();

    stored = [message('m0', 'Kvar')];
    await act(async () => {
      mockRealtime['messages-deleted']({ old: { id: 'm1' } });
    });

    expect(await screen.findByText('Kvar')).toBeTruthy();
    expect(screen.queryByText('Svarar Ella')).toBeNull();
    expect(useToastStore.getState().toast?.message).toContain('har tagits bort');
  });

  it('sends a reply again as an ordinary message when the original went away', async () => {
    await openChat([original]);
    await replyToOriginal();
    mockSend.mockRejectedValueOnce({ code: '23503' });
    await fireEvent.changeText(screen.getByLabelText('Meddelande'), 'Ja');
    await fireEvent.press(screen.getByLabelText('Skicka'));
    await waitFor(() => expect(mockSend).toHaveBeenCalledTimes(2));
    expect(mockSend).toHaveBeenLastCalledWith(expect.objectContaining({ replyToId: null }));
    const toast = useToastStore.getState().toast?.message;
    expect(toast).toContain('skickades som ett vanligt meddelande');
    expect(toast).not.toContain('borttaget');
    expect(toast).not.toContain('har tagits bort');
  });

  it('sends a reply without the link when the database has no reply column yet', async () => {
    await openChat([original]);
    await replyToOriginal();
    mockSend.mockRejectedValueOnce({ code: 'PGRST204' });
    await fireEvent.changeText(screen.getByLabelText('Meddelande'), 'Ja');
    await fireEvent.press(screen.getByLabelText('Skicka'));
    await waitFor(() => expect(mockSend).toHaveBeenCalledTimes(2));
    expect(mockSend).toHaveBeenLastCalledWith(expect.objectContaining({ replyToId: null }));
    expect(screen.queryByText(/Skickades inte/)).toBeNull();
  });

  it('keeps a failed reply retry from failing forever once the original is gone', async () => {
    await openChat([original]);
    await replyToOriginal();
    mockSend.mockRejectedValueOnce({ code: '08006' });
    await fireEvent.changeText(screen.getByLabelText('Meddelande'), 'Ja');
    await fireEvent.press(screen.getByLabelText('Skicka'));
    const retry = await screen.findByLabelText(/Skickades inte/);
    mockSend.mockRejectedValueOnce({ code: '23503' });
    await fireEvent.press(retry);

    await waitFor(() => expect(mockSend).toHaveBeenCalledTimes(3));
    expect(mockSend).toHaveBeenLastCalledWith(expect.objectContaining({ replyToId: null }));
    expect(screen.queryByLabelText(/Skickades inte/)).toBeNull();
    expect(useToastStore.getState().toast?.message).toContain('skickades som ett vanligt');
  });

  it('drops a reply being written when the screen moves to another conversation', async () => {
    const ui = await openChat([original]);
    await replyToOriginal();
    expect(screen.getByText('Svarar Ella')).toBeTruthy();

    mockRoute.id = 'c2';
    await ui.rerender(
      <QueryWrapper>
        <ConversationScreen />
      </QueryWrapper>,
    );

    expect(screen.queryByText('Svarar Ella')).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Meddelande'), 'Hej');
    await fireEvent.press(screen.getByLabelText('Skicka'));
    expect(mockSend).toHaveBeenCalledWith(
      expect.objectContaining({ conversationId: 'c2', replyToId: null }),
    );
  });

  it('gives one tick for starting a reply from the menu, none from the screen itself', async () => {
    await openChat([original]);
    await replyToOriginal();
    expect(haptic).not.toHaveBeenCalledWith('replyReady');
  });

  it('shows a quote with no claim that it is gone when the originals could not be read', async () => {
    await openChat([message('m2', 'Fem passar', { reply_to_id: 'old' })]);
    expect(screen.getByLabelText('Svar på ett meddelande')).toBeTruthy();
    expect(screen.queryByLabelText('Svar till ett meddelande som inte finns längre')).toBeNull();
  });

  it('says dig, not Du, in the label of a quote of my own message', async () => {
    const mine = message('m1', 'Ses vid macken', { sender_id: 'me' });
    const quoted = message('m2', 'Fem passar', {
      reply_to_id: 'm1',
      reply: {
        id: 'm1',
        body: 'Ses vid macken',
        sender_id: 'me',
        image_path: null,
        post_id: null,
        meetup_id: null,
        sender: { display_name: 'Mio' },
      },
    });
    await openChat([message('m0', 'Hej'), mine, quoted]);
    expect(screen.getByLabelText('Svar till dig: Ses vid macken')).toBeTruthy();
  });

  it('takes quotes off the screen when their original is unsent, even one that was not loaded', async () => {
    const quoted = message('m2', 'Fem passar', {
      reply_to_id: 'old',
      reply: {
        id: 'old',
        body: 'Gammalt',
        sender_id: 'ella',
        image_path: null,
        post_id: null,
        meetup_id: null,
        sender: { display_name: 'Ella' },
      },
    });
    await openChat([quoted]);
    expect(screen.getByLabelText('Svar till Ella: Gammalt')).toBeTruthy();

    stored = [{ ...quoted, reply_to_id: null, reply: undefined }];
    await act(async () => {
      mockRealtime['messages-deleted']({ old: { id: 'old' } });
    });

    await waitFor(() => expect(screen.queryByLabelText('Svar till Ella: Gammalt')).toBeNull());
    expect(screen.getByText('Fem passar')).toBeTruthy();
  });

  it('explains when a quote points at a message that is not loaded', async () => {
    const quoted = message('m2', 'Fem passar', {
      reply_to_id: 'old',
      reply: {
        id: 'old',
        body: 'Gammalt',
        sender_id: 'ella',
        image_path: null,
        post_id: null,
        meetup_id: null,
        sender: { display_name: 'Ella' },
      },
    });
    await openChat([quoted]);
    await fireEvent.press(screen.getByLabelText('Svar till Ella: Gammalt'));
    expect(useToastStore.getState().toast?.message).toContain('längre upp i chatten');
  });

  it('keeps a quote for an unreadable original as a notice', async () => {
    await openChat([message('m2', 'Fem passar', { reply_to_id: 'hidden', reply: null })]);
    expect(screen.getByLabelText('Svar till ett meddelande som inte finns längre')).toBeTruthy();
  });
});
