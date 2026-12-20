import { describe, expect, it } from '@jest/globals';

import { reactorsOfMessage } from '@/features/chat/reactors';
import type { Message } from '@/features/chat/api';
import type { Conversation } from '@/lib/chat-state';

const conversation = {
  conversation_members: [
    { user_id: 'u1', profiles: { display_name: 'Alva Ek', avatar_url: 'a.jpg' } },
  ],
} as unknown as Conversation;

const message = {
  reactions: [
    { user_id: 'u1', emoji: '🔥' },
    { user_id: 'me', emoji: '👍' },
    { user_id: 'ghost', emoji: '😂' },
  ],
} as unknown as Message;

describe('reactorsOfMessage', () => {
  it('names members, says Du for yourself and falls back for unknown people', () => {
    const rows = reactorsOfMessage(message, conversation, 'me');

    expect(rows.map((row) => row.name)).toEqual(['Alva Ek', 'Du', 'Okänd användare']);
    expect(rows.map((row) => row.emoji)).toEqual(['🔥', '👍', '😂']);
  });

  it('carries the avatar path of the member', () => {
    const rows = reactorsOfMessage(message, conversation, 'me');

    expect(rows[0].avatarPath).toBe('a.jpg');
    expect(rows[2].avatarPath).toBeUndefined();
  });
});
