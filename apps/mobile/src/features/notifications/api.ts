import { type ProfileSummary, PROFILE_CARD_NO_USERNAME } from '@/lib/profile';
import { supabase } from '@/lib/supabase';

export const NOTIFICATIONS_PAGE_SIZE = 20;

export const NOTIFICATION_KINDS = [
  'friend_request',
  'friend_accepted',
  'post_comment',
  'post_reaction',
  'meetup_interest',
  'meetup_invite',
] as const;

export type NotificationItemKind = (typeof NOTIFICATION_KINDS)[number];

export type NotificationActor = Pick<ProfileSummary, 'id' | 'display_name' | 'avatar_url'>;

export type NotificationItem = {
  id: string;
  kind: NotificationItemKind;
  createdAt: string;
  actor: NotificationActor | null;
  actorId: string;
  postId: string | null;
  meetupId: string | null;
};

export type NotificationCursor = { createdAt: string; id: string };

const SELECT = `id, kind, created_at, actor_id, post_id, meetup_id, actor:profiles!notifications_actor_id_fkey(${PROFILE_CARD_NO_USERNAME})`;

const MISSING_CODES = ['42P01', '42883', 'PGRST202', 'PGRST205'];

export function isMissingOnServer(error: { code?: string } | null | undefined): boolean {
  return !!error?.code && MISSING_CODES.includes(error.code);
}

function isKind(kind: string): kind is NotificationItemKind {
  return (NOTIFICATION_KINDS as readonly string[]).includes(kind);
}

export async function fetchNotifications(
  cursor: NotificationCursor | null,
): Promise<NotificationItem[]> {
  let query = supabase.from('notifications').select(SELECT);
  if (cursor) {
    query = query.or(
      `created_at.lt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`,
    );
  }
  const { data, error } = await query
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(NOTIFICATIONS_PAGE_SIZE);
  if (isMissingOnServer(error)) return [];
  if (error) throw error;
  return (data ?? []).filter((row) => isKind(row.kind)).map(toItem);
}

function toItem(row: {
  id: string;
  kind: string;
  created_at: string;
  actor_id: string;
  post_id: string | null;
  meetup_id: string | null;
  actor: NotificationActor | null;
}): NotificationItem {
  return {
    id: row.id,
    kind: row.kind as NotificationItemKind,
    createdAt: row.created_at,
    actor: row.actor,
    actorId: row.actor_id,
    postId: row.post_id,
    meetupId: row.meetup_id,
  };
}

export async function fetchHasNewNotifications(): Promise<boolean> {
  const { data, error } = await supabase.rpc('has_new_notifications');
  if (isMissingOnServer(error)) return false;
  if (error) throw error;
  return data === true;
}

export async function fetchNotificationsSeenUntil(userId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('notification_seen')
    .select('seen_until')
    .eq('user_id', userId)
    .maybeSingle();
  if (isMissingOnServer(error)) return null;
  if (error) throw error;
  return data?.seen_until ?? null;
}

export async function markNotificationsSeen(): Promise<void> {
  const { error } = await supabase.rpc('mark_notifications_seen');
  if (isMissingOnServer(error)) return;
  if (error) throw error;
}
