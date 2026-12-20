import { type ProfileSummary, PROFILE_CARD } from '@/lib/profile';
import type { DbRow, DbTables } from '@/lib/db-types';
import { t } from '@/i18n';
import { supabase } from '@/lib/supabase';
import { uploadFile } from '@/lib/image-upload';
import { signedUrls } from '@/lib/storage';
import { STATUS_MAX_LENGTH, type HeatCell } from './status';
import type { Spot, SpotKind, SpotPhoto, SpotPhotoRow, WarningType, WarningVotes } from './spots';

type LocationRow = DbRow<'locations'>;

export type FriendLocation = Omit<LocationRow, 'lat' | 'lng'> & {
  lat: number;
  lng: number;
  profile: ProfileSummary;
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
  hiddenUntil?: string | null;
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
  if (input.hiddenUntil !== undefined) {
    payload.hidden_until = input.hiddenUntil;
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

export async function setHiddenUntil(userId: string, until: string | null): Promise<void> {
  const { error } = await supabase
    .from('locations')
    .update({ hidden_until: until, updated_at: new Date().toISOString() })
    .eq('user_id', userId);
  if (error) throw error;
}

export async function fetchFriendLocations(userId: string): Promise<FriendLocation[]> {
  const { data, error } = await supabase
    .from('locations')
    .select(`*, profile:profiles(${PROFILE_CARD})`)
    .eq('sharing_enabled', true)
    .not('lat', 'is', null)
    .neq('user_id', userId);
  if (error) throw error;
  return (data ?? []) as unknown as FriendLocation[];
}

export async function fetchSpots(): Promise<Spot[]> {
  const { data, error } = await supabase
    .from('spots')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createSpot(input: {
  creatorId: string;
  kind: SpotKind;
  lat: number;
  lng: number;
  name?: string;
  warningType?: WarningType;
}): Promise<void> {
  const { error } = await supabase.from('spots').insert({
    creator_id: input.creatorId,
    kind: input.kind,
    lat: input.lat,
    lng: input.lng,
    name: input.kind === 'ragg' ? (input.name?.trim() ?? null) : null,
    warning_type: input.kind === 'varning' ? (input.warningType ?? null) : null,
  });
  if (error) throw error;
}

export async function deleteSpot(spotId: string): Promise<void> {
  const { error } = await supabase.from('spots').delete().eq('id', spotId);
  if (error) throw error;
}

export async function fetchSpotPhotoCounts(): Promise<Record<string, number>> {
  const { data, error } = await supabase.from('spot_photos').select('spot_id');
  if (error) throw error;
  return (data ?? []).reduce<Record<string, number>>((counts, row) => {
    counts[row.spot_id] = (counts[row.spot_id] ?? 0) + 1;
    return counts;
  }, {});
}

export async function fetchSpotPhotos(spotId: string): Promise<SpotPhoto[]> {
  const { data, error } = await supabase
    .from('spot_photos')
    .select('*, author:profiles!spot_photos_author_id_fkey(display_name)')
    .eq('spot_id', spotId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  const rows = data ?? [];
  if (!rows.length) return [];
  const urls = await signedUrls(
    'spot-photos',
    rows.map((row) => row.path),
  );
  return rows.map((row) => ({ ...row, url: urls.get(row.path) ?? null }));
}

export async function addSpotPhoto(spotId: string, userId: string, uri: string): Promise<void> {
  const path = await uploadFile('spot-photos', `${spotId}/${userId}-${Date.now()}`, uri);
  const { error } = await supabase
    .from('spot_photos')
    .insert({ spot_id: spotId, author_id: userId, path });
  if (error) {
    await supabase.storage.from('spot-photos').remove([path]);
    throw error;
  }
}

export async function deleteSpotPhoto(photo: Pick<SpotPhotoRow, 'id' | 'path'>): Promise<void> {
  const { error } = await supabase.from('spot_photos').delete().eq('id', photo.id);
  if (error) throw error;
  await supabase.storage.from('spot-photos').remove([photo.path]);
}

export async function fetchWarningVotes(spotId: string): Promise<WarningVotes> {
  const { data, error } = await supabase.rpc('warning_votes', { p_spot_id: spotId });
  if (error) throw error;
  const row = data?.[0];
  return {
    stillThere: row?.still_there ?? 0,
    gone: row?.gone ?? 0,
    myVote: row ? (row.my_vote ?? null) : null,
  };
}

export async function voteOnWarning(
  spotId: string,
  gone: boolean,
): Promise<{ stillThere: number; gone: number; cleared: boolean }> {
  const { data, error } = await supabase.rpc('vote_on_warning', {
    p_spot_id: spotId,
    p_gone: gone,
  });
  if (error) throw error;
  const row = data?.[0];
  return {
    stillThere: row?.still_there ?? 0,
    gone: row?.gone ?? 0,
    cleared: !!row?.cleared,
  };
}

export async function setMapStatus(userId: string, text: string | null): Promise<void> {
  const value = text?.trim() ? text.trim().slice(0, STATUS_MAX_LENGTH) : null;
  const { data, error } = await supabase
    .from('locations')
    .update({ status_text: value })
    .eq('user_id', userId)
    .select('user_id');
  if (error) throw error;
  if (!data?.length) {
    throw new Error(t('mapStatus.needsSharing'));
  }
}

export async function fetchEveningHeat(): Promise<HeatCell[]> {
  const { data, error } = await supabase.rpc('evening_heat');
  if (error) throw error;
  return data ?? [];
}
