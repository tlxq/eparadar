import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Linking } from 'react-native';

import { QueryWrapper } from '@/test-utils/query-client';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-worklets', () => ({ scheduleOnRN: jest.fn() }));
jest.mock('@/components/image-viewer', () => ({ ImageViewer: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/features/chat/components/swipe-to-reply', () => ({
  SwipeToReply: ({ children }: { children: ReactNode }) => children,
}));
jest.mock('@/hooks/use-signed-url', () => ({
  useSignedUrl: () => ({ data: 'https://example.com/a.jpg' }),
  useSignedPhoto: () => ({ state: 'ready', url: 'https://example.com/a.jpg', retry: jest.fn() }),
}));
jest.mock('@/features/feed/hooks', () => ({
  usePost: () => ({
    isLoading: false,
    data: { id: 'p1', body: 'Nytt däck', car: null, author: { display_name: 'Ella' } },
  }),
}));
jest.mock('@/features/meetups/api', () => ({
  fetchSharedMeetup: async () => ({
    id: 'mt1',
    title: 'Fika vid macken',
    vibe: 'chill',
    starts_at: '2027-02-01T15:00:00Z',
  }),
}));

import { MessageBubble } from '@/features/chat/components/message-bubble';
import type { Message } from '@/features/chat/api';

const base = {
  id: 'm1',
  conversation_id: 'c1',
  sender_id: 'ella',
  body: '',
  image_path: null,
  post_id: null,
  meetup_id: null,
  reply_to_id: null,
  created_at: '2027-01-18T10:00:00Z',
  sender: { id: 'ella', username: 'ella', display_name: 'Ella', avatar_url: null },
  reactions: [],
} as Message;

async function show(message: Message, onLongPress = jest.fn()) {
  const onReply = jest.fn();
  await render(
    <QueryWrapper>
      <MessageBubble
        message={message}
        isMine={false}
        showNames={false}
        myUserId="me"
        loadedIds={new Set()}
        onReply={onReply}
        onQuotePress={jest.fn()}
        onLongPress={onLongPress}
        onOpenImage={jest.fn()}
        onDoubleTap={jest.fn()}
        onToggleReaction={jest.fn()}
        onShowReactors={jest.fn()}
        onRetry={jest.fn()}
      />
    </QueryWrapper>,
  );
  return onReply;
}

const reply = { nativeEvent: { actionName: 'reply' } };

describe('Svara as a screen reader action', () => {
  it('is on a text message', async () => {
    const onReply = await show({ ...base, body: 'Hej' });
    const bubble = screen.getByRole('button');
    expect(bubble.props.accessibilityActions).toEqual([{ name: 'reply', label: 'Svara' }]);
    await fireEvent(bubble, 'accessibilityAction', reply);
    expect(onReply).toHaveBeenCalledWith(expect.objectContaining({ id: 'm1' }));
  });

  it('is on a picture', async () => {
    const onReply = await show({ ...base, image_path: 'c1/a.jpg' });
    await fireEvent(screen.getByRole('imagebutton'), 'accessibilityAction', reply);
    expect(onReply).toHaveBeenCalledTimes(1);
  });

  it('is on a shared post', async () => {
    const onReply = await show({ ...base, post_id: 'p1' });
    await fireEvent(await screen.findByLabelText(/Inlägg från Ella/), 'accessibilityAction', reply);
    expect(onReply).toHaveBeenCalledTimes(1);
  });

  it('is on a shared meetup', async () => {
    const onReply = await show({ ...base, meetup_id: 'mt1' });
    await fireEvent(await screen.findByLabelText(/Fika vid macken/), 'accessibilityAction', reply);
    expect(onReply).toHaveBeenCalledTimes(1);
  });

  it('is left out while the message is still sending', async () => {
    await show({ ...base, body: 'Hej', pending: true });
    const bubble = screen.getByRole('button');
    expect(bubble.props.accessibilityActions).toBeUndefined();
  });

  it('is left out of a message that failed to send', async () => {
    await show({ ...base, body: 'Hej', failed: true });
    for (const button of screen.getAllByRole('button')) {
      expect(button.props.accessibilityActions).toBeUndefined();
    }
  });
});

describe('Links in a message', () => {
  it('opens the address and keeps long press on the link', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const onLongPress = jest.fn();
    await show({ ...base, body: 'Titta www.exempel.se nu' }, onLongPress);
    const link = screen.getByRole('link');
    await fireEvent.press(link);
    expect(open).toHaveBeenCalledWith('https://www.exempel.se');
    await fireEvent(link, 'longPress');
    expect(onLongPress).toHaveBeenCalledWith(expect.objectContaining({ id: 'm1' }));
  });

  it('lets a screen reader open each address from the bubble', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await show({ ...base, body: 'www.a.se https://b.se www.a.se' });
    const bubble = screen.getByRole('button', { name: /www\.a\.se/ });
    expect(bubble.props.accessibilityActions).toEqual([
      { name: 'reply', label: 'Svara' },
      { name: 'https://www.a.se', label: 'Öppna https://www.a.se' },
      { name: 'https://b.se', label: 'Öppna https://b.se' },
    ]);
    await fireEvent(bubble, 'accessibilityAction', {
      nativeEvent: { actionName: 'https://b.se' },
    });
    expect(open).toHaveBeenCalledWith('https://b.se');
  });

  it('leaves a message without a link as one plain text', async () => {
    await show({ ...base, body: 'Hej' });
    expect(screen.queryByRole('link')).toBeNull();
  });
});
