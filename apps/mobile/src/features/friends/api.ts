import { type Profile, type ProfileSummary, PROFILE_CARD } from '@/lib/profile';
import type { DbRow } from '@/lib/db-types';
import { supabase } from '@/lib/supabase';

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

type SuggestedPolare = ProfileSummary & { mutual_count: number };

export async function fetchSuggestedPolare(): Promise<SuggestedPolare[]> {
  const { data, error } = await supabase.rpc('suggested_polare');
  if (error) throw error;
  return data ?? [];
}

export async function hideSuggestion(userId: string, hiddenId: string): Promise<void> {
  const { error } = await supabase
    .from('hidden_suggestions')
    .upsert({ user_id: userId, hidden_id: hiddenId }, { ignoreDuplicates: true });
  if (error) throw error;
}

export async function fetchSuggestMe(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('privacy_settings')
    .select('suggest_me')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data?.suggest_me ?? true;
}

export async function setSuggestMe(userId: string, suggestMe: boolean): Promise<void> {
  const { error } = await supabase
    .from('privacy_settings')
    .upsert(
      { user_id: userId, suggest_me: suggestMe, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' },
    );
  if (error) throw error;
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
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);
  if (error) throw error;
  return sortByName((data ?? []) as unknown as Friendship[], userId);
}

export function sortByName(friendships: Friendship[], myUserId: string): Friendship[] {
  return [...friendships].sort((a, b) =>
    friendProfile(a, myUserId).display_name.localeCompare(
      friendProfile(b, myUserId).display_name,
      'sv',
      { sensitivity: 'base' },
    ),
  );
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

export async function findPolare(username: string): Promise<ProfileSummary | null> {
  const { data, error } = await supabase.rpc('find_polare', { p_username: username });
  if (error) throw error;
  return data?.[0] ?? null;
}
