import { type Profile, type ProfileSummary, PROFILE_CARD } from '@/features/profile/api';
import type { DbRow, RpcRow } from '@/lib/db-types';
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

type MutualFriend = Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_url'>;

export async function fetchMutualFriends(userId: string): Promise<MutualFriend[]> {
  const { data, error } = await supabase.rpc('mutual_friends', { p_user_id: userId });
  if (error) throw error;
  return data ?? [];
}

type FriendshipStatus = 'pending' | 'accepted' | 'blocked';

type FriendshipRow = Omit<DbRow<'friendships'>, 'status'> & {
  status: FriendshipStatus;
};

export type Friendship = FriendshipRow & {
  requester: ProfileSummary;
  addressee: ProfileSummary;
};

export function friendProfile(friendship: Friendship, myUserId: string) {
  return friendship.requester_id === myUserId ? friendship.addressee : friendship.requester;
}

const FRIENDSHIP_SELECT =
  `*, requester:profiles!friendships_requester_id_fkey(${PROFILE_CARD}), addressee:profiles!friendships_addressee_id_fkey(${PROFILE_CARD})` as const;

export async function fetchBlocked(userId: string): Promise<Friendship[]> {
  const { data, error } = await supabase
    .from('friendships')
    .select(FRIENDSHIP_SELECT)
    .eq('status', 'blocked')
    .eq('blocked_by', userId)
    .order('responded_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Friendship[];
}

export async function fetchFriends(userId: string): Promise<Friendship[]> {
  const { data, error } = await supabase
    .from('friendships')
    .select(FRIENDSHIP_SELECT)
    .eq('status', 'accepted')
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
    .order('responded_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Friendship[];
}

export async function fetchPendingRequests(userId: string): Promise<Friendship[]> {
  const { data, error } = await supabase
    .from('friendships')
    .select(FRIENDSHIP_SELECT)
    .eq('addressee_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Friendship[];
}

export async function fetchOutgoingRequests(userId: string): Promise<Friendship[]> {
  const { data, error } = await supabase
    .from('friendships')
    .select(FRIENDSHIP_SELECT)
    .eq('requester_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Friendship[];
}

export async function sendFriendRequest(targetUserId: string): Promise<FriendshipRow> {
  const { data, error } = await supabase.rpc('send_friend_request', {
    target_user_id: targetUserId,
  });
  if (error) throw error;
  return data as FriendshipRow;
}

export async function respondToFriendRequest(requestId: string, accept: boolean): Promise<void> {
  const { error } = await supabase.rpc('respond_to_friend_request', {
    request_id: requestId,
    accept,
  });
  if (error) throw error;
}

export async function removeFriend(friendshipId: string): Promise<void> {
  const { error } = await supabase.from('friendships').delete().eq('id', friendshipId);
  if (error) throw error;
}
