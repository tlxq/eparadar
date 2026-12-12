import { t } from '@/i18n';
import { supabase } from '@/lib/supabase';
import { PROFILE_CARD_NO_USERNAME, type Profile } from '@/features/profile/api';
import type { DbTables } from '@/lib/db-types';
import { HOUR_MS, MINUTE_MS } from '@/lib/time';

const HERE_NOW_WINDOW_MINUTES = 30;
const RECENT_PAST_HOURS = 3;

export type Meetup = {
  id: string;
  creator_id: string;
  title: string;
  vibe: string;
  lat: number;
  lng: number;
  starts_at: string;
  description: string | null;
  interest_count: number;
  here_now_count: number;
};

type MeetupDetail = Meetup & {
  creator: Pick<Profile, 'id' | 'display_name' | 'avatar_url'> | null;
  interested: Pick<Profile, 'id' | 'display_name' | 'avatar_url'>[];
  hereNow: Pick<Profile, 'id' | 'display_name' | 'avatar_url'>[];
  isInterested: boolean;
  myInvite: MeetupInviteStatus | null;
  invitedIds: string[];
};

export type MeetupInviteStatus = 'invited' | 'going' | 'declined';

export async function fetchMeetups(): Promise<Meetup[]> {
  const cutoff = new Date(Date.now() - RECENT_PAST_HOURS * HOUR_MS).toISOString();
  const { data, error } = await supabase
    .from('meetups_with_stats')
    .select('*')
    .gte('starts_at', cutoff)
    .order('starts_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Meetup[];
}

export type MyMeetupInvite = { meetup_id: string; status: MeetupInviteStatus };

export async function fetchMyMeetupInvites(myUserId: string): Promise<MyMeetupInvite[]> {
  const { data, error } = await supabase
    .from('meetup_invites')
    .select('meetup_id, status')
    .eq('invitee_id', myUserId)
    .neq('status', 'declined');
  if (error) throw error;
  const invites = (data ?? []) as MyMeetupInvite[];
  const { data: interests, error: interestError } = await supabase
    .from('meetup_interests')
    .select('meetup_id')
    .eq('user_id', myUserId);
  if (interestError) throw interestError;
  const known = new Set(invites.map((i) => i.meetup_id));
  const joined = (interests ?? [])
    .filter((i) => !known.has(i.meetup_id))
    .map((i): MyMeetupInvite => ({ meetup_id: i.meetup_id, status: 'going' }));
  return [...invites, ...joined];
}

export async function fetchMeetupDetail(meetupId: string, myUserId: string): Promise<MeetupDetail> {
  const hereCutoff = new Date(Date.now() - HERE_NOW_WINDOW_MINUTES * MINUTE_MS).toISOString();

  const [meetupRes, creatorRes, interestedRes, hereNowRes, myInterestRes, invitesRes] =
    await Promise.all([
      supabase.from('meetups_with_stats').select('*').eq('id', meetupId).single(),
      supabase
        .from('meetups')
        .select(`creator:profiles!meetups_creator_id_fkey(${PROFILE_CARD_NO_USERNAME})`)
        .eq('id', meetupId)
        .single(),
      supabase
        .from('meetup_interests')
        .select(`profile:profiles(${PROFILE_CARD_NO_USERNAME})`)
        .eq('meetup_id', meetupId),
      supabase
        .from('meetup_checkins')
        .select(`profile:profiles(${PROFILE_CARD_NO_USERNAME})`)
        .eq('meetup_id', meetupId)
        .gte('checked_in_at', hereCutoff),
      supabase
        .from('meetup_interests')
        .select('user_id')
        .eq('meetup_id', meetupId)
        .eq('user_id', myUserId)
        .maybeSingle(),
      supabase.from('meetup_invites').select('invitee_id, status').eq('meetup_id', meetupId),
    ]);

  if (meetupRes.error) {
    console.error('[fetchMeetupDetail] meetup', meetupRes.error);
    throw meetupRes.error;
  }
  if (creatorRes.error) {
    console.error('[fetchMeetupDetail] creator', creatorRes.error);
    throw creatorRes.error;
  }
  if (interestedRes.error) {
    console.error('[fetchMeetupDetail] interested', interestedRes.error);
    throw interestedRes.error;
  }
  if (hereNowRes.error) {
    console.error('[fetchMeetupDetail] hereNow', hereNowRes.error);
    throw hereNowRes.error;
  }
  if (myInterestRes.error) {
    console.error('[fetchMeetupDetail] myInterest', myInterestRes.error);
    throw myInterestRes.error;
  }

  if (invitesRes.error) {
    console.error('[fetchMeetupDetail] invites', invitesRes.error);
    throw invitesRes.error;
  }
  const invites = invitesRes.data ?? [];
  const mine = invites.find((row) => row.invitee_id === myUserId);

  return {
    ...(meetupRes.data as Meetup),
    myInvite: (mine?.status as MeetupInviteStatus | undefined) ?? null,
    invitedIds: invites.map((row) => row.invitee_id),
    creator: creatorRes.data.creator as MeetupDetail['creator'],
    interested: (interestedRes.data ?? [])
      .map((row) => row.profile)
      .filter(Boolean) as MeetupDetail['interested'],
    hereNow: (hereNowRes.data ?? [])
      .map((row) => row.profile)
      .filter(Boolean) as MeetupDetail['hereNow'],
    isInterested: !!myInterestRes.data,
  };
}

export async function createMeetup(input: {
  creatorId: string;
  title: string;
  vibe: string;
  lat: number;
  lng: number;
  startsAt: string;
  description?: string | null;
}): Promise<Meetup> {
  const payload: DbTables['meetups']['Insert'] = {
    creator_id: input.creatorId,
    title: input.title,
    vibe: input.vibe,
    lat: input.lat,
    lng: input.lng,
    starts_at: input.startsAt,
    description: input.description?.trim() || null,
  };
  const { data, error } = await supabase.from('meetups').insert(payload).select().single();
  if (error) throw error;
  return { ...data, interest_count: 0, here_now_count: 0 };
}

export async function updateMeetup(
  meetupId: string,
  patch: {
    title?: string;
    vibe?: string;
    startsAt?: string;
    description?: string | null;
    lat?: number;
    lng?: number;
  },
): Promise<void> {
  const update: DbTables['meetups']['Update'] = {};
  if (patch.title !== undefined) update.title = patch.title.trim();
  if (patch.vibe !== undefined) update.vibe = patch.vibe;
  if (patch.startsAt !== undefined) update.starts_at = patch.startsAt;
  if (patch.description !== undefined) update.description = patch.description?.trim() || null;
  if (patch.lat !== undefined) update.lat = patch.lat;
  if (patch.lng !== undefined) update.lng = patch.lng;
  const { data, error } = await supabase
    .from('meetups')
    .update(update)
    .eq('id', meetupId)
    .select('id');
  if (error) throw error;
  if (!data?.length) throw new Error(t('meetupForm.onlyCreatorEdit'));
}

export async function deleteMeetup(meetupId: string): Promise<void> {
  const { data, error } = await supabase.from('meetups').delete().eq('id', meetupId).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error(t('meetupForm.onlyCreatorDelete'));
}

export async function setInterested(
  meetupId: string,
  userId: string,
  interested: boolean,
): Promise<void> {
  if (interested) {
    const { error } = await supabase
      .from('meetup_interests')
      .insert({ meetup_id: meetupId, user_id: userId });
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('meetup_interests')
      .delete()
      .eq('meetup_id', meetupId)
      .eq('user_id', userId);
    if (error) throw error;
  }
}

export async function inviteToMeetup(meetupId: string, inviteeIds: string[]): Promise<number> {
  const { data, error } = await supabase.rpc('invite_to_meetup', {
    p_meetup_id: meetupId,
    p_invitee_ids: inviteeIds,
  });
  if (error) throw error;
  return data ?? 0;
}

export async function answerMeetupInvite(meetupId: string, going: boolean): Promise<void> {
  const { error } = await supabase.rpc('answer_meetup_invite', {
    p_meetup_id: meetupId,
    p_going: going,
  });
  if (error) throw error;
}

export async function checkInAtMeetup(
  meetupId: string,
  lat: number,
  lng: number,
): Promise<boolean> {
  const { data, error } = await supabase.rpc('check_in_at_meetup', {
    p_meetup_id: meetupId,
    p_lat: lat,
    p_lng: lng,
  });
  if (error) throw error;
  return !!data;
}

export async function fetchSharedMeetup(
  meetupId: string,
): Promise<Pick<Meetup, 'id' | 'title' | 'vibe' | 'starts_at'> | null> {
  const { data, error } = await supabase
    .from('meetups')
    .select('id, title, vibe, starts_at')
    .eq('id', meetupId)
    .maybeSingle();
  if (error) throw error;
  return data;
}
