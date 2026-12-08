alter table public.reports add column mailed_at timestamptz;

update public.reports set mailed_at = created_at;

create index reports_unmailed_idx on public.reports (created_at) where mailed_at is null;

create table public.report_mails (
  id bigint generated always as identity primary key,
  report_id uuid not null,
  reporter_id uuid not null,
  sent_at timestamptz not null default now()
);

create index report_mails_reporter_time_idx on public.report_mails (reporter_id, sent_at);
create index report_mails_time_idx on public.report_mails (sent_at);

alter table public.report_mails enable row level security;

revoke all on table public.report_mails from public, anon, authenticated;

create function public.send_report_mail(p_report_id uuid, p_reporter_id uuid) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  secret_key text;
  function_url text;
  rolled_up uuid[];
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

  perform pg_advisory_xact_lock(hashtextextended('send_report_mail', 0));

  if exists (
    select 1 from report_mails
    where reporter_id = p_reporter_id and sent_at > now() - interval '1 hour'
  ) or (
    select count(*) from report_mails where sent_at > now() - interval '1 day'
  ) >= 30 then
    return false;
  end if;

  with held as (
    select id from reports
    where mailed_at is null and id <> p_report_id
    order by created_at
    limit 20
    for update skip locked
  ), swept as (
    update reports r set mailed_at = now()
    from held where r.id = held.id
    returning r.id
  )
  select coalesce(array_agg(id), '{}') into rolled_up from swept;

  update reports set mailed_at = now() where id = p_report_id;
  insert into report_mails (report_id, reporter_id) values (p_report_id, p_reporter_id);

  perform net.http_post(
    url := function_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'apiKey', secret_key),
    body := jsonb_build_object('report_id', p_report_id, 'rolled_up', to_jsonb(rolled_up))
  );
  return true;
end;
$$;

revoke execute on function public.send_report_mail(uuid, uuid) from public, anon, authenticated;
grant execute on function public.send_report_mail(uuid, uuid) to service_role;

create or replace function public.notify_report() returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform send_report_mail(new.id, new.reporter_id);
  return null;
end;
$$;

revoke execute on function public.notify_report() from public, anon, authenticated;
grant execute on function public.notify_report() to service_role;

create function public.flush_report_mails() returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  held record;
begin
  delete from report_mails where sent_at < now() - interval '2 days';

  select r.id, r.reporter_id into held
  from reports r
  where r.mailed_at is null
    and not exists (
      select 1 from report_mails m
      where m.reporter_id = r.reporter_id and m.sent_at > now() - interval '1 hour'
    )
  order by r.created_at desc
  limit 1;

  if found then
    perform send_report_mail(held.id, held.reporter_id);
  end if;
end;
$$;

revoke execute on function public.flush_report_mails() from public, anon, authenticated;

select cron.schedule('flush-report-mails', '*/15 * * * *', 'select public.flush_report_mails()');
