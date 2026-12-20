import type { DbRow } from '@/lib/db-types';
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
