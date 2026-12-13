create table public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);

create index post_comments_post_id_idx on public.post_comments (post_id, created_at);
create index post_comments_author_id_idx on public.post_comments (author_id);

alter table public.post_comments enable row level security;

revoke all on table public.post_comments from public, anon;
revoke update on table public.post_comments from authenticated;
grant select, insert, delete on table public.post_comments to authenticated;

create policy "comments are visible to everyone who sees the post, except across a block"
  on public.post_comments for select to authenticated
  using (
    exists (select 1 from public.posts p where p.id = post_comments.post_id)
    and not public.is_blocked_between((select auth.uid()), post_comments.author_id)
  );

create policy "a person comments as themselves on a post they can see"
  on public.post_comments for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (select 1 from public.posts p where p.id = post_comments.post_id)
  );

create policy "the commenter or the post author removes a comment"
  on public.post_comments for delete to authenticated
  using (
    author_id = (select auth.uid())
    or exists (
      select 1 from public.posts p
      where p.id = post_comments.post_id and p.author_id = (select auth.uid())
    )
  );

create trigger on_post_comments_insert_send_push
  after insert on public.post_comments
  for each row execute function public.trigger_send_push();

alter table public.notification_settings
  add column comments boolean not null default true;

alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type = any (array['post', 'message', 'profile', 'spot', 'spot_photo', 'meetup', 'status', 'conversation', 'comment']));

CREATE OR REPLACE FUNCTION public.report_content(p_target_type text, p_target_id uuid, p_reason text, p_details text DEFAULT NULL::text) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
declare
  caller uuid := auth.uid();
  target_user uuid;
  target_text text;
  target_found boolean := false;
  clean_details text := nullif(btrim(p_details), '');
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;

  if p_reason = 'annat' and clean_details is null then
    raise exception 'Skriv kort vad det gäller.';
  end if;

  if p_target_type = 'post' then
    select author_id, coalesce(body, '') || coalesce(' [bild: ' || image_url || ']', '')
      into target_user, target_text from posts where id = p_target_id;
  elsif p_target_type = 'message' then
    select sender_id, btrim(body || coalesce(' [bild: ' || image_path || ']', ''))
      into target_user, target_text from messages where id = p_target_id;
  elsif p_target_type = 'profile' then
    select p.id, p.display_name || ' (@' || p.username || ')' || coalesce(' ' || b.bio, '')
      into target_user, target_text
      from profiles p left join profile_bios b on b.user_id = p.id
      where p.id = p_target_id;
  elsif p_target_type = 'spot' then
    select creator_id, coalesce(name, warning_type) into target_user, target_text
      from spots where id = p_target_id;
  elsif p_target_type = 'spot_photo' then
    select author_id, '[bild: ' || path || ']' into target_user, target_text
      from spot_photos where id = p_target_id;
  elsif p_target_type = 'meetup' then
    select creator_id, title into target_user, target_text from meetups where id = p_target_id;
  elsif p_target_type = 'status' then
    select user_id, 'Status: ' || status_text into target_user, target_text
      from locations
      where user_id = p_target_id and status_text is not null and status_expires_at > now();
  elsif p_target_type = 'comment' then
    select author_id, body into target_user, target_text from post_comments where id = p_target_id;
  elsif p_target_type = 'conversation' then
    select true, 'Grupp: ' || coalesce(name, '(inget namn)') || coalesce(' [bild: ' || avatar_path || ']', '')
      into target_found, target_text
      from conversations where id = p_target_id and is_group;
  else
    raise exception 'Okänd typ.';
  end if;

  if target_user is null and not coalesce(target_found, false) then
    raise exception 'Hittade inte det du vill rapportera.';
  end if;

  if target_user = caller then
    raise exception 'Du kan inte rapportera dig själv.';
  end if;

  if (
    select count(*) from reports
    where reporter_id = caller and created_at > now() - interval '1 hour'
  ) >= 20 then
    raise exception 'Du har rapporterat mycket på kort tid. Vänta en stund och testa igen.';
  end if;

  target_text := left(target_text, 1000);

  insert into reports (reporter_id, reported_user_id, target_type, target_id, reason, details, snapshot)
  values (caller, target_user, p_target_type, p_target_id, p_reason, clean_details, target_text)
  on conflict (reporter_id, target_type, target_id, md5(coalesce(snapshot, ''))) do nothing;
end;
$$;

CREATE OR REPLACE FUNCTION public.admin_remove_reported_content(p_report_id uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  report reports%rowtype;
  file_path text;
  removed boolean := false;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if not public.is_admin() then
    raise exception 'Bara för admin.' using errcode = '42501';
  end if;

  select * into report from reports where id = p_report_id;
  if not found then
    raise exception 'Hittade inte rapporten.';
  end if;

  if report.target_type = 'post' then
    delete from posts where id = report.target_id returning image_url into file_path;
    removed := found;
    if file_path is not null then
      insert into storage_cleanup (bucket, path) values ('post-images', file_path) on conflict do nothing;
    end if;
  elsif report.target_type = 'message' then
    delete from messages where id = report.target_id returning image_path into file_path;
    removed := found;
    if file_path is not null then
      insert into storage_cleanup (bucket, path) values ('chat-images', file_path) on conflict do nothing;
    end if;
  elsif report.target_type = 'spot' then
    delete from spots where id = report.target_id;
    removed := found;
  elsif report.target_type = 'spot_photo' then
    delete from spot_photos where id = report.target_id;
    removed := found;
  elsif report.target_type = 'meetup' then
    delete from meetups where id = report.target_id;
    removed := found;
  elsif report.target_type = 'status' then
    update locations set status_text = null
    where user_id = report.target_id
      and status_text is not null
      and 'Status: ' || status_text = report.snapshot;
    removed := found;
  elsif report.target_type = 'comment' then
    delete from post_comments where id = report.target_id;
    removed := found;
  elsif report.target_type = 'conversation' then
    select avatar_path into file_path from conversations where id = report.target_id and is_group;
    update conversations set name = null, avatar_path = null
    where id = report.target_id and is_group;
    removed := found;
    if file_path is not null then
      insert into storage_cleanup (bucket, path) values ('group-avatars', file_path) on conflict do nothing;
    end if;
  else
    raise exception 'Den här typen går inte att ta bort härifrån.';
  end if;

  update reports set status = 'handled'
  where status = 'open'
    and target_type = report.target_type
    and target_id = report.target_id
    and (report.target_type not in ('status', 'conversation') or snapshot is not distinct from report.snapshot);

  return removed;
end;
$$;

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
    'app_events', coalesce((
      select jsonb_agg(jsonb_build_object('event', e.event_name, 'at', e.created_at))
      from analytics_events e where e.user_id = me
    ), '[]'::jsonb)
  );
end;
$$;
