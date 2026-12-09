create table public.problem_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  message text not null check (char_length(btrim(message)) between 1 and 1000),
  screen text check (char_length(screen) <= 200),
  app_version text check (char_length(app_version) <= 40),
  device text check (char_length(device) <= 100),
  screenshot_path text,
  mailed_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);

create index problem_reports_reporter_time_idx on public.problem_reports (reporter_id, created_at);
create index problem_reports_time_idx on public.problem_reports (created_at);
create index problem_reports_expires_idx on public.problem_reports (expires_at);
create index problem_reports_unmailed_idx on public.problem_reports (created_at) where mailed_at is null;

alter table public.problem_reports enable row level security;

revoke all on table public.problem_reports from public, anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('problem-screenshots', 'problem-screenshots', false, 10485760, '{image/jpeg,image/png,image/webp}')
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "users upload their own problem screenshots" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'problem-screenshots'
    and public.owns_storage_folder(name)
    and public.storage_upload_allowed(bucket_id, name)
  );

create or replace function public.storage_upload_allowed(p_bucket text, p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me text := (select auth.uid())::text;
  max_files int;
  used_files int;
  used_bytes bigint;
begin
  if me is null then
    return false;
  end if;

  if lower(coalesce(storage.extension(p_name), '')) not in ('jpg', 'jpeg', 'png', 'webp') then
    return false;
  end if;

  max_files := case p_bucket
    when 'avatars' then 10
    when 'group-avatars' then 10
    when 'car-photos' then 20
    when 'spot-photos' then 30
    when 'post-images' then 30
    when 'chat-images' then 100
    when 'problem-screenshots' then 10
    else 0
  end;

  select count(*) filter (
           where bucket_id = p_bucket
             and name <> p_name
             and (p_bucket in ('avatars', 'group-avatars') or created_at > now() - interval '24 hours')
         ),
         coalesce(sum(coalesce((metadata ->> 'size')::bigint, 0)) filter (where not (bucket_id = p_bucket and name = p_name)), 0)
    into used_files, used_bytes
    from storage.objects
   where owner_id = me;

  return used_files < max_files and used_bytes < 500 * 1024 * 1024;
end;
$$;
revoke execute on function public.storage_upload_allowed(text, text) from public, anon;
grant execute on function public.storage_upload_allowed(text, text) to authenticated;

create function public.report_problem(
  p_message text,
  p_screen text default null,
  p_app_version text default null,
  p_device text default null,
  p_screenshot_path text default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  clean_message text := nullif(btrim(p_message), '');
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;

  if clean_message is null then
    raise exception 'Skriv kort vad som hände.';
  end if;

  if p_screenshot_path is not null and not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'problem-screenshots'
      and o.name = p_screenshot_path
      and o.owner_id = caller::text
  ) then
    raise exception 'Hittade inte bilden. Testa igen.';
  end if;

  if (
    select count(*) from public.problem_reports
    where reporter_id = caller and created_at > now() - interval '1 hour'
  ) >= 5 or (
    select count(*) from public.problem_reports
    where reporter_id = caller and created_at > now() - interval '1 day'
  ) >= 20 then
    raise exception 'Du har skickat många rapporter på kort tid. Vänta en stund och testa igen.';
  end if;

  insert into public.problem_reports (reporter_id, message, screen, app_version, device, screenshot_path)
  values (caller, left(clean_message, 1000), left(p_screen, 200), left(p_app_version, 40), left(p_device, 100), p_screenshot_path);
end;
$$;

revoke execute on function public.report_problem(text, text, text, text, text) from public, anon;
grant execute on function public.report_problem(text, text, text, text, text) to authenticated;

create function public.send_problem_mail(p_problem_id uuid) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  secret_key text;
  function_url text;
begin
  select decrypted_secret into secret_key
  from vault.decrypted_secrets
  where name = 'edge_function_secret_key';

  select decrypted_secret into function_url
  from vault.decrypted_secrets
  where name = 'notify_report_function_url';

  if secret_key is null or function_url is null then
    return false;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('send_problem_mail', 0));

  if (
    select count(*) from public.problem_reports where mailed_at > now() - interval '1 day'
  ) >= 50 then
    return false;
  end if;

  update public.problem_reports set mailed_at = now()
  where id = p_problem_id and mailed_at is null;
  if not found then
    return false;
  end if;

  perform net.http_post(
    url := function_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'apiKey', secret_key),
    body := jsonb_build_object('problem_id', p_problem_id)
  );
  return true;
end;
$$;

revoke execute on function public.send_problem_mail(uuid) from public, anon, authenticated;

create function public.release_problem_mail(p_problem_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.problem_reports set mailed_at = null where id = p_problem_id;
end;
$$;

revoke execute on function public.release_problem_mail(uuid) from public, anon, authenticated;
grant execute on function public.release_problem_mail(uuid) to service_role;

create function public.notify_problem_report() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.send_problem_mail(new.id);
  return null;
end;
$$;

revoke execute on function public.notify_problem_report() from public, anon, authenticated;

create trigger problem_reports_notify
  after insert on public.problem_reports
  for each row execute function public.notify_problem_report();

create function public.flush_problem_mails() returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  held uuid;
  sent integer := 0;
begin
  for held in
    select id from public.problem_reports
    where mailed_at is null and created_at < now() - interval '10 minutes'
    order by created_at
    limit 10
  loop
    exit when not public.send_problem_mail(held);
    sent := sent + 1;
  end loop;
  return sent;
end;
$$;

revoke execute on function public.flush_problem_mails() from public, anon, authenticated;

select cron.schedule('flush-problem-mails', '*/15 * * * *', 'select public.flush_problem_mails()');

create function public.queue_problem_screenshot() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.screenshot_path is not null then
    insert into public.storage_cleanup (bucket, path)
    values ('problem-screenshots', old.screenshot_path)
    on conflict do nothing;
  end if;
  return null;
end;
$$;

revoke execute on function public.queue_problem_screenshot() from public, anon, authenticated;

create trigger problem_reports_queue_screenshot
  after delete on public.problem_reports
  for each row execute function public.queue_problem_screenshot();

create function public.purge_expired_problem_reports() returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  purged integer;
begin
  delete from public.problem_reports where expires_at <= now();
  get diagnostics purged = row_count;
  return purged;
end;
$$;

revoke execute on function public.purge_expired_problem_reports() from public, anon, authenticated;

select cron.schedule('purge-expired-problem-reports', '23 * * * *', 'select public.purge_expired_problem_reports()');

create or replace function public.queue_orphan_storage_files()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  queued integer;
begin
  insert into public.storage_cleanup (bucket, path)
  select o.bucket_id, o.name
  from storage.objects o
  where o.created_at < now() - interval '24 hours'
    and (
      (o.bucket_id = 'avatars' and not exists (
        select 1 from public.profiles p where p.avatar_url = o.name))
      or (o.bucket_id = 'group-avatars' and not exists (
        select 1 from public.conversations c where c.avatar_path = o.name))
      or (o.bucket_id = 'car-photos' and not exists (
        select 1 from public.cars c
        where split_part(split_part(c.photo_url, '?', 1), '/object/public/car-photos/', 2) = o.name))
      or (o.bucket_id = 'spot-photos' and not exists (
        select 1 from public.spot_photos s where s.path = o.name))
      or (o.bucket_id = 'post-images' and not exists (
        select 1 from public.posts p where p.image_url = o.name))
      or (o.bucket_id = 'chat-images' and not exists (
        select 1 from public.messages m where m.image_path = o.name))
      or (o.bucket_id = 'problem-screenshots' and not exists (
        select 1 from public.problem_reports r where r.screenshot_path = o.name))
    )
  on conflict do nothing;

  get diagnostics queued = row_count;
  return queued;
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
