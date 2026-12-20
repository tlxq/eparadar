import type { DbTables } from '@/lib/db-types';
import { supabase } from '@/lib/supabase';
import type { NotificationKind } from '@/lib/push-notifications';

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

export async function fetchMyBirthYear(userId: string): Promise<number | null> {
  const { data, error } = await supabase
    .from('user_ages')
    .select('birth_year')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data?.birth_year ?? null;
}

export async function saveBirthDate(birthDate: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('set_my_birth_date', { p_birth_date: birthDate });
  if (error) throw error;
  return data === true;
}

export async function exportMyData(): Promise<string> {
  const { data, error } = await supabase.rpc('export_my_data');
  if (error) throw error;
  return JSON.stringify(data, null, 2);
}
