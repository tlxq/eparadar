import type { Car } from '@/features/cars/api';
import { type ProfileSummary, PROFILE_CARD } from '@/features/profile/api';
import type { DbRow, DbTables } from '@/lib/db-types';
import { supabase, supabaseKey, supabaseUrl } from '@/lib/supabase';

type LocationRow = DbRow<'locations'>;

export type FriendLocation = Omit<LocationRow, 'lat' | 'lng'> & {
  lat: number;
  lng: number;
  profile: ProfileSummary & {
    cars: Pick<Car, 'color' | 'created_at'>[];
  };
};

export async function fetchMyLocation(userId: string): Promise<LocationRow | null> {
  const { data, error } = await supabase
    .from('locations')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function upsertLocation(input: {
  userId: string;
  lat: number;
  lng: number;
  heading?: number | null;
  moving?: boolean;
  sharingEnabled?: boolean;
  sharingUntil?: string | null;
}): Promise<boolean> {
  const payload: DbTables['locations']['Insert'] = {
    user_id: input.userId,
    lat: input.lat,
    lng: input.lng,
    heading: input.heading ?? null,
    moving: input.moving ?? false,
    updated_at: new Date().toISOString(),
  };
  if (input.sharingEnabled !== undefined) {
    payload.sharing_enabled = input.sharingEnabled;
  }
  if (input.sharingUntil !== undefined) {
    payload.sharing_until = input.sharingUntil;
  }
  const { data, error } = await supabase
    .from('locations')
    .upsert(payload, { onConflict: 'user_id' })
    .select('sharing_enabled')
    .single();
  if (error) throw error;
  return data.sharing_enabled;
}

export async function setLocationSharing(userId: string, enabled: boolean): Promise<void> {
  const { error } = await supabase
    .from('locations')
    .update({ sharing_enabled: enabled, updated_at: new Date().toISOString() })
    .eq('user_id', userId);
  if (error) throw error;
}

export async function setSharingUntil(userId: string, until: string | null): Promise<void> {
  const { error } = await supabase
    .from('locations')
    .update({ sharing_until: until, updated_at: new Date().toISOString() })
    .eq('user_id', userId);
  if (error) throw error;
}

export function setSharingUntilOnLeave(userId: string, accessToken: string, until: string) {
  fetch(`${supabaseUrl}/rest/v1/locations?user_id=eq.${userId}`, {
    method: 'PATCH',
    keepalive: true,
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ sharing_until: until }),
  }).catch(() => undefined);
}

export async function fetchFriendLocations(userId: string): Promise<FriendLocation[]> {
  const { data, error } = await supabase
    .from('locations')
    .select(`*, profile:profiles(${PROFILE_CARD}, cars(color, created_at))`)
    .eq('sharing_enabled', true)
    .not('lat', 'is', null)
    .neq('user_id', userId);
  if (error) throw error;
  return (data ?? []) as unknown as FriendLocation[];
}
