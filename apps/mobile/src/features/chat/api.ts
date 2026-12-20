import { t } from '@/i18n';
import { type ProfileSummary, PROFILE_CARD } from '@/features/profile/api';
import { lastActivity } from '@/lib/chat-state';
import type { DbRow } from '@/lib/db-types';
import { uploadFile } from '@/lib/image-upload';
import { supabase } from '@/lib/supabase';

export const MAX_MESSAGE_LENGTH = 2000;

export type ConversationMember = {
  user_id: string;
  last_read_at: string | null;
  role: 'admin' | 'member';
  joined_at?: string;
  added_at?: string | null;
  profiles: ProfileSummary | null;
};

export type Conversation = DbRow<'conversations'> & {
  conversation_members: ConversationMember[];
  messages?: {
    body: string;
    created_at: string;
    sender_id: string;
    image_path: string | null;
    post_id: string | null;
  }[];
  muted_until?: string | null;
};

export type Message = DbRow<'messages'> & {
  sender: ProfileSummary | null;
  reactions: { user_id: string; emoji: string }[];
  pending?: boolean;
  failed?: boolean;
  localImageUri?: string;
};

export function memberName(member: ConversationMember): string {
  return member.profiles?.display_name ?? t('words.unknownUser');
}

export function conversationTitle(conversation: Conversation, myUserId: string): string {
  if (conversation.is_group) {
    return conversation.name ?? t('chat.group');
  }
  const other = conversation.conversation_members.find((member) => member.user_id !== myUserId);
  return other?.profiles?.display_name ?? t('words.unknownUser');
}

export function conversationAvatarPath(
  conversation: Conversation,
  myUserId: string,
): string | null {
  if (conversation.is_group) return null;
  const other = conversation.conversation_members.find((member) => member.user_id !== myUserId);
  return other?.profiles?.avatar_url ?? null;
}

export async function renameConversation(conversationId: string, name: string): Promise<void> {
  const { error } = await supabase.rpc('rename_conversation', {
    p_conversation_id: conversationId,
    p_name: name,
  });
  if (error) throw error;
}

export async function setGroupAvatar(conversationId: string, uri: string | null): Promise<void> {
  const path = uri
    ? await uploadFile('group-avatars', `${conversationId}/${Date.now()}`, uri)
    : null;
  const { data: previous, error } = await supabase.rpc('set_group_avatar', {
    p_conversation_id: conversationId,
    p_path: path as string,
  });
  if (error) {
    if (path) await supabase.storage.from('group-avatars').remove([path]);
    throw error;
  }
  if (previous && previous !== path) {
    await supabase.storage.from('group-avatars').remove([previous]);
  }
}

export async function leaveConversation(conversationId: string): Promise<void> {
  const { error } = await supabase.rpc('leave_conversation', { p_conversation_id: conversationId });
  if (error) throw error;
}

export async function clearConversation(conversationId: string): Promise<void> {
  const { error } = await supabase.rpc('clear_conversation', {
    p_conversation_id: conversationId,
  });
  if (error) throw error;
}

export async function removeMember(conversationId: string, userId: string): Promise<void> {
  const { error } = await supabase.rpc('remove_member', {
    p_conversation_id: conversationId,
    p_user_id: userId,
  });
  if (error) throw error;
}

export async function markConversationRead(conversationId: string): Promise<void> {
  const { error } = await supabase.rpc('mark_conversation_read', {
    p_conversation_id: conversationId,
  });
  if (error) throw error;
}

export async function unsendMessage(messageId: string, imagePath?: string | null): Promise<void> {
  const { error } = await supabase.rpc('unsend_message', { p_message_id: messageId });
  if (error) throw error;
  if (imagePath) {
    await supabase.storage.from('chat-images').remove([imagePath]);
  }
}

export async function fetchConversations(): Promise<Conversation[]> {
  const [
    { data, error },
    { data: mutes, error: mutesError },
    { data: clears, error: clearsError },
  ] = await Promise.all([
    supabase
      .from('conversations')
      .select(
        `*, conversation_members(user_id, last_read_at, role, added_at, profiles(${PROFILE_CARD})), messages(body, created_at, sender_id, image_path, post_id)`,
      )
      .order('created_at', { foreignTable: 'messages', ascending: false })
      .limit(1, { foreignTable: 'messages' }),
    supabase
      .from('conversation_mutes')
      .select('conversation_id, muted_until')
      .gt('muted_until', new Date().toISOString()),
    supabase.from('conversation_clears').select('conversation_id'),
  ]);
  if (error) throw error;
  if (mutesError) throw mutesError;
  if (clearsError) throw clearsError;
  const cleared = new Set((clears ?? []).map((clear) => clear.conversation_id));
  const mutedUntil = new Map((mutes ?? []).map((mute) => [mute.conversation_id, mute.muted_until]));
  const conversations = ((data ?? []) as unknown as Conversation[])
    .filter((conversation) => !cleared.has(conversation.id) || conversation.messages?.length)
    .map((conversation) => ({
      ...conversation,
      muted_until: mutedUntil.get(conversation.id) ?? null,
    }));
  return conversations.sort((a, b) => lastActivity(b) - lastActivity(a));
}

export const MUTE_FOREVER = 'infinity';

export async function setConversationMute(
  conversationId: string,
  until: Date | typeof MUTE_FOREVER | null,
): Promise<void> {
  const { error } = await supabase.rpc('set_conversation_mute', {
    p_conversation_id: conversationId,
    p_until: (until instanceof Date ? until.toISOString() : until) as string,
  });
  if (error) throw error;
}

export async function addConversationMembers(
  conversationId: string,
  userIds: string[],
): Promise<number> {
  const { data, error } = await supabase.rpc('add_conversation_members', {
    p_conversation_id: conversationId,
    p_user_ids: userIds,
  });
  if (error) throw error;
  return data ?? 0;
}

export async function fetchConversation(conversationId: string): Promise<Conversation> {
  const { data, error } = await supabase
    .from('conversations')
    .select(
      `*, conversation_members(user_id, last_read_at, role, joined_at, added_at, profiles(${PROFILE_CARD}))`,
    )
    .eq('id', conversationId)
    .single();
  if (error) throw error;
  return data as unknown as Conversation;
}

export async function createConversation(input: {
  otherUserIds: string[];
  groupName?: string | null;
}): Promise<string> {
  const { data, error } = await supabase.rpc('create_conversation', {
    other_user_ids: input.otherUserIds,
    group_name: input.groupName ?? undefined,
  });
  if (error) throw error;
  return data as string;
}

const MESSAGES_LIMIT = 1000;

export async function fetchMessages(conversationId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select(
      `*, sender:profiles!messages_sender_id_fkey(${PROFILE_CARD}), reactions:message_reactions(user_id, emoji)`,
    )
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(MESSAGES_LIMIT);
  if (error) throw error;
  return ((data ?? []) as unknown as Message[]).reverse();
}

export async function sendMessage(input: {
  id?: string;
  conversationId: string;
  senderId: string;
  body: string;
  imagePath?: string | null;
  postId?: string | null;
  meetupId?: string | null;
}) {
  const { error } = await supabase.from('messages').insert({
    id: input.id,
    conversation_id: input.conversationId,
    sender_id: input.senderId,
    body: input.body,
    image_path: input.imagePath ?? null,
    post_id: input.postId ?? null,
    meetup_id: input.meetupId ?? null,
  });
  if (error && !(input.id && error.code === '23505')) throw error;
}

export async function toggleReaction(messageId: string, emoji: string): Promise<void> {
  const { error } = await supabase.rpc('toggle_reaction', {
    p_message_id: messageId,
    p_emoji: emoji,
  });
  if (error) throw error;
}
