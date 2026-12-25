create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in (
    'friend_request', 'friend_accepted', 'post_comment', 'post_reaction', 'meetup_interest', 'meetup_invite'
  )),
  friendship_id uuid references public.friendships (id) on delete cascade,
  post_id uuid references public.posts (id) on delete cascade,
  comment_id uuid references public.post_comments (id) on delete cascade,
  meetup_id uuid references public.meetups (id) on delete cascade,
  withdrawn boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days',
  check (recipient_id <> actor_id),
  check (
    (kind in ('friend_request', 'friend_accepted')
      and friendship_id is not null and post_id is null and comment_id is null and meetup_id is null)
    or (kind = 'post_comment'
      and post_id is not null and comment_id is not null and friendship_id is null and meetup_id is null)
    or (kind = 'post_reaction'
      and post_id is not null and comment_id is null and friendship_id is null and meetup_id is null)
    or (kind in ('meetup_interest', 'meetup_invite')
      and meetup_id is not null and post_id is null and comment_id is null and friendship_id is null)
  )
);

create unique index notifications_once_idx on public.notifications (
  recipient_id, kind, actor_id, (coalesce(comment_id, post_id, meetup_id, friendship_id))
);
create index notifications_recipient_page_idx on public.notifications (recipient_id, created_at desc, id desc);
create index notifications_actor_id_idx on public.notifications (actor_id);
create index notifications_friendship_id_idx on public.notifications (friendship_id) where friendship_id is not null;
create index notifications_post_id_idx on public.notifications (post_id) where post_id is not null;
create index notifications_comment_id_idx on public.notifications (comment_id) where comment_id is not null;
create index notifications_meetup_id_idx on public.notifications (meetup_id) where meetup_id is not null;
create index notifications_expires_at_idx on public.notifications (expires_at);

alter table public.notifications enable row level security;

revoke all on table public.notifications from public, anon;
revoke insert, update, delete on table public.notifications from authenticated;
grant select on table public.notifications to authenticated;

create policy "people read their own notifications, except from someone they blocked or who blocked them"
  on public.notifications for select to authenticated
  using (
    recipient_id = (select auth.uid())
    and expires_at > now()
    and not withdrawn
    and not private.is_blocked_between((select auth.uid()), actor_id)
  );

create table public.notification_seen (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  seen_until timestamptz not null
);

alter table public.notification_seen enable row level security;

revoke all on table public.notification_seen from public, anon;
revoke insert, update, delete on table public.notification_seen from authenticated;
grant select on table public.notification_seen to authenticated;

create policy "people read their own seen time"
  on public.notification_seen for select to authenticated
  using (user_id = (select auth.uid()));

create function public.mark_notifications_seen() returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;
  insert into public.notification_seen (user_id, seen_until)
  values (caller, now())
  on conflict (user_id) do update set seen_until = excluded.seen_until;
end;
$$;

revoke execute on function public.mark_notifications_seen() from public, anon;
grant execute on function public.mark_notifications_seen() to authenticated;

create function public.has_new_notifications() returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.notifications n
    where n.created_at > coalesce(
      (select s.seen_until from public.notification_seen s where s.user_id = (select auth.uid())),
      '-infinity'::timestamptz
    )
  );
$$;

revoke execute on function public.has_new_notifications() from public, anon;
grant execute on function public.has_new_notifications() to authenticated;

create function public.add_notification(
  p_recipient uuid,
  p_actor uuid,
  p_kind text,
  p_friendship uuid default null,
  p_post uuid default null,
  p_comment uuid default null,
  p_meetup uuid default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_recipient is null or p_actor is null or p_recipient = p_actor then
    return;
  end if;
  if exists (
    select 1 from public.friendships f
    where f.user_a = least(p_recipient, p_actor)
      and f.user_b = greatest(p_recipient, p_actor)
      and f.status = 'blocked'
  ) then
    return;
  end if;
  insert into public.notifications (recipient_id, actor_id, kind, friendship_id, post_id, comment_id, meetup_id)
  values (p_recipient, p_actor, p_kind, p_friendship, p_post, p_comment, p_meetup)
  on conflict (recipient_id, kind, actor_id, (coalesce(comment_id, post_id, meetup_id, friendship_id)))
  do update set withdrawn = false;
exception when others then
  raise warning 'notification % not saved: %', p_kind, sqlerrm;
end;
$$;

revoke execute on function public.add_notification(uuid, uuid, text, uuid, uuid, uuid, uuid)
  from public, anon, authenticated;

create function public.notify_friendship_insert() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'pending' then
    perform public.add_notification(new.addressee_id, new.requester_id, 'friend_request', p_friendship => new.id);
  end if;
  return null;
end;
$$;

create function public.notify_friendship_update() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'accepted' and old.status is distinct from 'accepted' then
    delete from public.notifications where friendship_id = new.id and kind = 'friend_request';
    perform public.add_notification(new.requester_id, new.addressee_id, 'friend_accepted', p_friendship => new.id);
  elsif new.status = 'blocked' then
    delete from public.notifications where friendship_id = new.id;
  end if;
  return null;
end;
$$;

create function public.notify_comment_insert() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  post_author uuid;
begin
  select p.author_id into post_author from public.posts p where p.id = new.post_id;
  perform public.add_notification(post_author, new.author_id, 'post_comment', p_post => new.post_id, p_comment => new.id);
  return null;
end;
$$;

create function public.notify_reaction_insert() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  post_author uuid;
begin
  select p.author_id into post_author from public.posts p where p.id = new.post_id;
  perform public.add_notification(post_author, new.user_id, 'post_reaction', p_post => new.post_id);
  return null;
end;
$$;

create function public.notify_reaction_delete() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.post_reactions r where r.post_id = old.post_id and r.user_id = old.user_id
  ) then
    update public.notifications set withdrawn = true
    where kind = 'post_reaction' and post_id = old.post_id and actor_id = old.user_id;
  end if;
  return null;
end;
$$;

create function public.notify_interest_insert() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  creator uuid;
begin
  select m.creator_id into creator from public.meetups m where m.id = new.meetup_id;
  perform public.add_notification(creator, new.user_id, 'meetup_interest', p_meetup => new.meetup_id);
  return null;
end;
$$;

create function public.notify_interest_delete() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.notifications set withdrawn = true
  where kind = 'meetup_interest' and meetup_id = old.meetup_id and actor_id = old.user_id;
  return null;
end;
$$;

create function public.notify_invite_insert() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.add_notification(new.invitee_id, new.inviter_id, 'meetup_invite', p_meetup => new.meetup_id);
  return null;
end;
$$;

revoke execute on function public.notify_friendship_insert() from public, anon, authenticated;
revoke execute on function public.notify_friendship_update() from public, anon, authenticated;
revoke execute on function public.notify_comment_insert() from public, anon, authenticated;
revoke execute on function public.notify_reaction_insert() from public, anon, authenticated;
revoke execute on function public.notify_reaction_delete() from public, anon, authenticated;
revoke execute on function public.notify_interest_insert() from public, anon, authenticated;
revoke execute on function public.notify_interest_delete() from public, anon, authenticated;
revoke execute on function public.notify_invite_insert() from public, anon, authenticated;

create trigger notify_on_friendships_insert
  after insert on public.friendships
  for each row execute function public.notify_friendship_insert();
create trigger notify_on_friendships_update
  after update of status on public.friendships
  for each row execute function public.notify_friendship_update();
create trigger notify_on_post_comments_insert
  after insert on public.post_comments
  for each row execute function public.notify_comment_insert();
create trigger notify_on_post_reactions_insert
  after insert on public.post_reactions
  for each row execute function public.notify_reaction_insert();
create trigger notify_on_post_reactions_delete
  after delete on public.post_reactions
  for each row execute function public.notify_reaction_delete();
create trigger notify_on_meetup_interests_insert
  after insert on public.meetup_interests
  for each row execute function public.notify_interest_insert();
create trigger notify_on_meetup_interests_delete
  after delete on public.meetup_interests
  for each row execute function public.notify_interest_delete();
create trigger notify_on_meetup_invites_insert
  after insert on public.meetup_invites
  for each row execute function public.notify_invite_insert();

create or replace function public.purge_expired_map_data() returns void
  language plpgsql security definer
  set search_path to 'public'
as $$
begin
  update locations
  set hidden_until = null
  where hidden_until <= now();

  update locations
  set lat = null, lng = null, heading = null, moving = false
  where lat is not null
    and (updated_at < now() - interval '8 hours' or fade_at(updated_at) <= now());

  update locations
  set status_text = null
  where status_text is not null and status_expires_at < now();

  delete from heat_points
  where seen_at < now() - interval '12 hours' or fade_at(seen_at) <= now();
  delete from spot_photos where expires_at < now();
  delete from spots where expires_at < now();
  delete from meetup_checkins where checked_in_at < now() - interval '12 hours';
  delete from meetups where starts_at < now() - interval '1 day';
  delete from notifications where expires_at <= now();
end;
$$;

create or replace function public.export_my_data()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Not authenticated';
  end if;

  return jsonb_build_object(
    'exported_at', now(),
    'profile', (select to_jsonb(p) || jsonb_build_object('bio', (select b.bio from profile_bios b where b.user_id = me)) from profiles p where p.id = me),
    'birth_year', (select a.birth_year from user_ages a where a.user_id = me),
    'cars', coalesce((select jsonb_agg(to_jsonb(c)) from cars c where c.owner_id = me), '[]'::jsonb),
    'posts', coalesce((select jsonb_agg(to_jsonb(p)) from posts p where p.author_id = me), '[]'::jsonb),
    'post_places', coalesce((select jsonb_agg(to_jsonb(pp)) from post_places pp where pp.author_id = me), '[]'::jsonb),
    'post_reactions', coalesce((select jsonb_agg(to_jsonb(r)) from post_reactions r where r.user_id = me), '[]'::jsonb),
    'friendships', coalesce((
      select jsonb_agg(jsonb_build_object(
        'with_user_id', case when f.requester_id = me then f.addressee_id else f.requester_id end,
        'status', f.status,
        'created_at', f.created_at
      ))
      from friendships f where me in (f.requester_id, f.addressee_id)
    ), '[]'::jsonb),
    'conversations', coalesce((
      select jsonb_agg(to_jsonb(cm)) from conversation_members cm where cm.user_id = me
    ), '[]'::jsonb),
    'conversation_mutes', coalesce((
      select jsonb_agg(jsonb_build_object('conversation_id', m.conversation_id, 'muted_until', m.muted_until))
      from conversation_mutes m where m.user_id = me
    ), '[]'::jsonb),
    'messages_sent', coalesce((
      select jsonb_agg(to_jsonb(m) order by m.created_at) from messages m where m.sender_id = me
    ), '[]'::jsonb),
    'location', (select to_jsonb(l) from locations l where l.user_id = me),
    'spots', coalesce((select jsonb_agg(to_jsonb(s)) from spots s where s.creator_id = me), '[]'::jsonb),
    'spot_photos', coalesce((select jsonb_agg(to_jsonb(s)) from spot_photos s where s.author_id = me), '[]'::jsonb),
    'warning_votes', coalesce((select jsonb_agg(to_jsonb(v)) from spot_votes v where v.user_id = me), '[]'::jsonb),
    'meetups', coalesce((select jsonb_agg(to_jsonb(m)) from meetups m where m.creator_id = me), '[]'::jsonb),
    'meetup_interests', coalesce((select jsonb_agg(to_jsonb(i)) from meetup_interests i where i.user_id = me), '[]'::jsonb),
    'meetup_checkins', coalesce((select jsonb_agg(to_jsonb(c)) from meetup_checkins c where c.user_id = me), '[]'::jsonb),
    'meetup_invites', coalesce((
      select jsonb_agg(jsonb_build_object('meetup_id', i.meetup_id, 'invitee_id', i.invitee_id, 'inviter_id', i.inviter_id, 'status', i.status, 'created_at', i.created_at))
      from meetup_invites i where me in (i.invitee_id, i.inviter_id)
    ), '[]'::jsonb),
    'post_comments', coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at) from post_comments c where c.author_id = me), '[]'::jsonb),
    'reports_filed', coalesce((
      select jsonb_agg(jsonb_build_object('target_type', r.target_type, 'reason', r.reason, 'details', r.details, 'created_at', r.created_at))
      from reports r where r.reporter_id = me
    ), '[]'::jsonb),
    'problem_reports', coalesce((
      select jsonb_agg(jsonb_build_object('message', r.message, 'screen', r.screen, 'app_version', r.app_version, 'device', r.device, 'screenshot_path', r.screenshot_path, 'created_at', r.created_at))
      from problem_reports r where r.reporter_id = me
    ), '[]'::jsonb),
    'push_devices', coalesce((
      select jsonb_agg(jsonb_build_object('platform', t.platform, 'created_at', t.created_at))
      from push_tokens t where t.user_id = me
    ), '[]'::jsonb),
    'hidden_suggestions', coalesce((
      select jsonb_agg(jsonb_build_object('hidden_id', h.hidden_id, 'created_at', h.created_at))
      from hidden_suggestions h where h.user_id = me
    ), '[]'::jsonb),
    'privacy_settings', (select jsonb_build_object('suggest_me', s.suggest_me) from privacy_settings s where s.user_id = me),
    'notifications', coalesce((
      select jsonb_agg(jsonb_build_object('kind', n.kind, 'recipient_id', n.recipient_id, 'actor_id', n.actor_id, 'friendship_id', n.friendship_id, 'post_id', n.post_id, 'comment_id', n.comment_id, 'meetup_id', n.meetup_id, 'withdrawn', n.withdrawn, 'created_at', n.created_at, 'expires_at', n.expires_at))
      from notifications n where n.actor_id = me or (n.recipient_id = me and not n.withdrawn)
    ), '[]'::jsonb),
    'notifications_seen_until', (select s.seen_until from notification_seen s where s.user_id = me),
    'app_events', coalesce((
      select jsonb_agg(jsonb_build_object('event', e.event_name, 'at', e.created_at))
      from analytics_events e where e.user_id = me
    ), '[]'::jsonb)
  );
end;
$$;
