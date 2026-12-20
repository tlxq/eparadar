create table public.hidden_suggestions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  hidden_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, hidden_id),
  check (user_id <> hidden_id)
);

create index hidden_suggestions_hidden_id_idx on public.hidden_suggestions (hidden_id);

alter table public.hidden_suggestions enable row level security;

create policy "people read the suggestions they hid"
  on public.hidden_suggestions for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "people hide a suggestion"
  on public.hidden_suggestions for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "people unhide a suggestion"
  on public.hidden_suggestions for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.hidden_suggestions from anon;
grant select, insert, delete on public.hidden_suggestions to authenticated;

create table public.privacy_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  suggest_me boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.privacy_settings enable row level security;

create policy "people read their own privacy settings"
  on public.privacy_settings for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "people create their own privacy settings"
  on public.privacy_settings for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "people change their own privacy settings"
  on public.privacy_settings for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.privacy_settings from anon;
grant select, insert, update on public.privacy_settings to authenticated;

create or replace function public.suggested_polare()
 RETURNS TABLE(id uuid, username text, display_name text, avatar_url text, mutual_count integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;

  return query
  with mine as (
    select case when f.user_a = caller then f.user_b else f.user_a end as polare_id
    from public.friendships f
    where f.status = 'accepted' and caller in (f.user_a, f.user_b)
  ), candidates as (
    select case when f.user_a = m.polare_id then f.user_b else f.user_a end as candidate_id,
           count(*)::int as mutual
    from mine m
    join public.friendships f on f.status = 'accepted' and m.polare_id in (f.user_a, f.user_b)
    group by 1
  ), picked as (
    select p.id, p.username, p.display_name, p.avatar_url, c.mutual
    from candidates c
    join public.profiles p on p.id = c.candidate_id
    where c.candidate_id <> caller
      and p.username <> 'user_' || substr(p.id::text, 1, 8)
      and public.same_age_group_pair(caller, p.id)
      and not exists (
        select 1 from public.hidden_suggestions h
        where h.user_id = caller and h.hidden_id = p.id
      )
      and not exists (
        select 1 from public.privacy_settings s
        where s.user_id = p.id and not s.suggest_me
      )
      and not exists (
        select 1 from public.friendships f
        where f.user_a = least(caller, p.id) and f.user_b = greatest(caller, p.id)
      )
    order by c.mutual desc, p.display_name, p.id
    limit 10
  ), noted as (
    insert into public.polare_lookups (finder_id, found_id)
    select caller, picked.id from picked
    on conflict (finder_id, found_id) do update set expires_at = excluded.expires_at
  )
  select picked.id, picked.username, picked.display_name, picked.avatar_url, picked.mutual
  from picked
  order by picked.mutual desc, picked.display_name, picked.id;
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
    'app_events', coalesce((
      select jsonb_agg(jsonb_build_object('event', e.event_name, 'at', e.created_at))
      from analytics_events e where e.user_id = me
    ), '[]'::jsonb)
  );
end;
$$;
