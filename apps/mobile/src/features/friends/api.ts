import type { RpcRow } from '@/lib/db-types';
import { supabase } from '@/lib/supabase';

type MeetupSuggestion = RpcRow<'suggested_friends_from_meetups'>;

type MutualSuggestion = RpcRow<'suggested_friends_mutual'>;

export async function fetchMeetupSuggestions(): Promise<MeetupSuggestion[]> {
  const { data, error } = await supabase.rpc('suggested_friends_from_meetups');
  if (error) throw error;
  return data ?? [];
}

export async function fetchMutualSuggestions(): Promise<MutualSuggestion[]> {
  const { data, error } = await supabase.rpc('suggested_friends_mutual');
  if (error) throw error;
  return data ?? [];
}

export async function blockUser(targetUserId: string): Promise<void> {
  const { error } = await supabase.rpc('block_user', { target_user_id: targetUserId });
  if (error) throw error;
}

export async function unblockUser(targetUserId: string): Promise<void> {
  const { error } = await supabase.rpc('unblock_user', { target_user_id: targetUserId });
  if (error) throw error;
}
