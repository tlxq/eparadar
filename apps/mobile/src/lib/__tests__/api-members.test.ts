import { describe, expect, it, jest } from '@jest/globals';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/captcha', () => ({ requestCaptchaToken: async () => 'tok' }));

import {
  conversationAvatarPath,
  conversationTitle,
  memberName,
  type Conversation,
  type ConversationMember,
} from '@/features/chat/api';

const me: ConversationMember = {
  user_id: 'me',
  last_read_at: null,
  role: 'member',
  profiles: { id: 'me', username: 'demo_du', display_name: 'Demo Du', avatar_url: null },
} as ConversationMember;

const hidden: ConversationMember = {
  user_id: 'blocker',
  last_read_at: null,
  role: 'member',
  profiles: null,
};

const dm = {
  id: 'c1',
  name: null,
  is_group: false,
  conversation_members: [me, hidden],
  messages: [],
} as unknown as Conversation;

describe('a member whose profile is hidden', () => {
  it('is named Okänd användare', () => {
    expect(memberName(hidden)).toBe('Okänd användare');
  });

  it('gives a direct chat the unknown title and no avatar', () => {
    expect(conversationTitle(dm, 'me')).toBe('Okänd användare');
    expect(conversationAvatarPath(dm, 'me')).toBeNull();
  });
});
