import type { DbRow, DbTables } from '@/lib/db-types';
import { supabase } from '@/lib/supabase';

export type Profile = DbRow<'profiles'> & { bio: string | null };

export type ProfileSummary = Pick<
  DbRow<'profiles'>,
  'id' | 'username' | 'display_name' | 'avatar_url'
>;

export const PROFILE_CARD = 'id, username, display_name, avatar_url';

export const PROFILE_CARD_NO_USERNAME = 'id, display_name, avatar_url';

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, display_name, avatar_url, created_at, onboarded_at, profile_bios(bio)')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { profile_bios: bioRow, ...profile } = data;
  return { ...profile, bio: bioRow?.bio ?? null };
}

export async function removeAvatar(userId: string, avatarPath: string | null): Promise<void> {
  const { error } = await supabase.from('profiles').update({ avatar_url: null }).eq('id', userId);
  if (error) throw error;
  await removeAvatarFile(avatarPath);
}

export async function removeAvatarFile(avatarPath: string | null): Promise<void> {
  if (avatarPath) await supabase.storage.from('avatars').remove([avatarPath]);
}

export async function completeOnboarding(userId: string): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ onboarded_at: new Date().toISOString() })
    .eq('id', userId);
  if (error) throw error;
}

export async function setNameAndUsername(
  userId: string,
  input: { displayName: string; username: string },
): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ display_name: input.displayName, username: input.username })
    .eq('id', userId);
  if (error) throw error;
}

export async function isUsernameAvailable(username: string): Promise<boolean | null> {
  const { data, error } = await supabase.rpc('username_available', { p_username: username });
  if (error) throw error;
  return data;
}

export async function updateProfile(input: {
  displayName: string;
  bio: string | null;
  avatarPath?: string;
}) {
  const { error } = await supabase.rpc('update_my_profile', {
    p_display_name: input.displayName,
    p_bio: input.bio ?? '',
    p_avatar_url: input.avatarPath,
  });
  if (error) throw error;
}

export type NotificationKind = 'messages' | 'friend_requests' | 'meets' | 'comments';

export type NotificationSettings = Record<NotificationKind, boolean>;

export async function fetchNotificationSettings(userId: string): Promise<NotificationSettings> {
  const { data, error } = await supabase
    .from('notification_settings')
    .select('messages, friend_requests, meets, comments')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data ?? { messages: true, friend_requests: true, meets: true, comments: true };
}

export async function setNotificationSetting(
  userId: string,
  kind: NotificationKind,
  enabled: boolean,
): Promise<void> {
  const row: DbTables['notification_settings']['Insert'] = {
    user_id: userId,
    updated_at: new Date().toISOString(),
  };
  row[kind] = enabled;
  const { error } = await supabase
    .from('notification_settings')
    .upsert(row, { onConflict: 'user_id' });
  if (error) throw error;
}
