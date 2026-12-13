create table public.meetup_invites (
  meetup_id uuid not null references public.meetups (id) on delete cascade,
  invitee_id uuid not null references public.profiles (id) on delete cascade,
  inviter_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'invited' check (status in ('invited', 'going', 'declined')),
  created_at timestamptz not null default now(),
  primary key (meetup_id, invitee_id)
);

create index meetup_invites_invitee_id_idx on public.meetup_invites (invitee_id);
create index meetup_invites_inviter_id_idx on public.meetup_invites (inviter_id);

alter table public.meetup_invites enable row level security;

revoke all on table public.meetup_invites from public, anon;
revoke insert, update, delete on table public.meetup_invites from authenticated;
grant select on table public.meetup_invites to authenticated;

create policy "invites are visible to the invitee and, unless declined, the maker"
  on public.meetup_invites for select to authenticated
  using (
    exists (
      select 1 from public.meetups m
      where m.id = meetup_invites.meetup_id
        and m.starts_at > now() - interval '1 day'
        and (
          meetup_invites.invitee_id = (select auth.uid())
          or (m.creator_id = (select auth.uid()) and meetup_invites.status <> 'declined')
        )
    )
  );

create function public.invite_to_meetup(p_meetup_id uuid, p_invitee_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  caller uuid := auth.uid();
  m meetups;
  ids uuid[];
  existing integer;
  added integer;
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;

  select * into m from meetups
  where id = p_meetup_id and creator_id = caller and starts_at > now() - interval '1 day';
  if m.id is null then
    raise exception 'Hänget hittades inte.';
  end if;

  select coalesce(array_agg(distinct x), '{}') into ids
  from unnest(coalesce(p_invitee_ids, '{}')) as x
  where x is not null;

  if cardinality(ids) = 0 then
    return 0;
  end if;

  if caller = any (ids) then
    raise exception 'Du kan inte bjuda in dig själv.';
  end if;

  if exists (
    select 1 from unnest(ids) as x
    where not is_friend(caller, x) or is_blocked_between(caller, x)
  ) then
    raise exception 'Du kan bara bjuda in dina polare.';
  end if;

  select count(*) into existing from meetup_invites where meetup_id = p_meetup_id;
  if existing + (
    select count(*) from unnest(ids) as x
    where not exists (
      select 1 from meetup_invites i where i.meetup_id = p_meetup_id and i.invitee_id = x
    )
  ) > 20 then
    raise exception 'Du kan bjuda in högst 20 polare till ett häng.';
  end if;

  insert into meetup_invites (meetup_id, invitee_id, inviter_id)
  select p_meetup_id, x, caller from unnest(ids) as x
  on conflict (meetup_id, invitee_id) do nothing;

  get diagnostics added = row_count;
  return added;
end;
$$;

create function public.answer_meetup_invite(p_meetup_id uuid, p_going boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  caller uuid := auth.uid();
  inv meetup_invites;
  m meetups;
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;
  if p_going is null then
    raise exception 'Svaret saknas.';
  end if;

  select * into inv from meetup_invites
  where meetup_id = p_meetup_id and invitee_id = caller;
  select * into m from meetups
  where id = p_meetup_id and starts_at > now() - interval '1 day';
  if inv.meetup_id is null or m.id is null then
    raise exception 'Inbjudan hittades inte.';
  end if;

  if p_going then
    if is_blocked_between(caller, m.creator_id) then
      raise exception 'Inbjudan hittades inte.';
    end if;
    update meetup_invites set status = 'going'
    where meetup_id = p_meetup_id and invitee_id = caller;
    insert into meetup_interests (meetup_id, user_id)
    values (p_meetup_id, caller)
    on conflict (meetup_id, user_id) do nothing;
  else
    update meetup_invites set status = 'declined'
    where meetup_id = p_meetup_id and invitee_id = caller;
    delete from meetup_interests where meetup_id = p_meetup_id and user_id = caller;
  end if;
end;
$$;

revoke execute on function public.invite_to_meetup(uuid, uuid[]) from public, anon;
grant execute on function public.invite_to_meetup(uuid, uuid[]) to authenticated;
revoke execute on function public.answer_meetup_invite(uuid, boolean) from public, anon;
grant execute on function public.answer_meetup_invite(uuid, boolean) to authenticated;

create trigger on_meetup_invites_insert_send_push
  after insert on public.meetup_invites
  for each row execute function public.trigger_send_push();

CREATE OR REPLACE FUNCTION public.export_my_data() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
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
    'app_events', coalesce((
      select jsonb_agg(jsonb_build_object('event', e.event_name, 'at', e.created_at))
      from analytics_events e where e.user_id = me
    ), '[]'::jsonb)
  );
end;
$$;

alter publication supabase_realtime add table public.meetup_invites;
