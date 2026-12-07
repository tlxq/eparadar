create table public.waitlist_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  attempted_at timestamptz not null default now()
);

create index waitlist_attempts_ip_time_idx on public.waitlist_attempts (ip_hash, attempted_at);

alter table public.waitlist_attempts enable row level security;

revoke all on table public.waitlist_attempts from public, anon, authenticated;
revoke all on table public.waitlist from public, anon, authenticated;

create function public.join_waitlist(p_email text, p_ip text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  ip_key text := encode(sha256(convert_to(coalesce(p_ip, 'unknown'), 'UTF8')), 'hex');
  email_value text := lower(btrim(coalesce(p_email, '')));
  recent int;
begin
  perform pg_advisory_xact_lock(hashtextextended(ip_key, 0));

  delete from public.waitlist_attempts where attempted_at < now() - interval '10 minutes';

  insert into public.waitlist_attempts (ip_hash) values (ip_key);

  select count(*) into recent from public.waitlist_attempts
  where ip_hash = ip_key and attempted_at > now() - interval '10 minutes';

  if recent > 5 then
    return 'limited';
  end if;

  if length(email_value) > 254 or email_value !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    return 'invalid';
  end if;

  insert into public.waitlist (email) values (email_value) on conflict (email) do nothing;
  return 'ok';
end;
$$;

revoke execute on function public.join_waitlist(text, text) from public, anon, authenticated;
grant execute on function public.join_waitlist(text, text) to service_role;

create function public.purge_waitlist_attempts()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.waitlist_attempts where attempted_at < now() - interval '10 minutes';
$$;

revoke execute on function public.purge_waitlist_attempts() from public, anon, authenticated;

select cron.schedule('purge-waitlist-attempts', '*/10 * * * *', 'select public.purge_waitlist_attempts()');
