alter table public.waitlist_attempts rename to rate_limit_attempts;
alter table public.rate_limit_attempts add column scope text not null default 'waitlist';
alter table public.rate_limit_attempts alter column scope drop default;
alter index public.waitlist_attempts_ip_time_idx rename to rate_limit_attempts_ip_time_idx;
alter table public.rate_limit_attempts rename constraint waitlist_attempts_pkey to rate_limit_attempts_pkey;

create index rate_limit_attempts_scope_ip_time_idx on public.rate_limit_attempts (scope, ip_hash, attempted_at);
drop index public.rate_limit_attempts_ip_time_idx;

create function public.hit_rate_limit(p_scope text, p_ip text, p_max int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  ip_key text := encode(sha256(convert_to(coalesce(p_ip, 'unknown'), 'UTF8')), 'hex');
  recent int;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_scope || ip_key, 0));

  delete from public.rate_limit_attempts where attempted_at < now() - interval '10 minutes';

  insert into public.rate_limit_attempts (scope, ip_hash) values (p_scope, ip_key);

  select count(*) into recent from public.rate_limit_attempts
  where scope = p_scope and ip_hash = ip_key and attempted_at > now() - interval '10 minutes';

  return recent > p_max;
end;
$$;

revoke execute on function public.hit_rate_limit(text, text, int) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, text, int) to service_role;

create or replace function public.join_waitlist(p_email text, p_ip text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  email_value text := lower(btrim(coalesce(p_email, '')));
  inserted int;
begin
  if public.hit_rate_limit('waitlist', p_ip, 5) then
    return 'limited';
  end if;

  if length(email_value) > 254 or email_value !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    return 'invalid';
  end if;

  insert into public.waitlist (email) values (email_value) on conflict (email) do nothing;
  get diagnostics inserted = row_count;

  if inserted = 0 then
    return 'duplicate';
  end if;
  return 'ok';
end;
$$;

revoke execute on function public.join_waitlist(text, text) from public, anon, authenticated;
grant execute on function public.join_waitlist(text, text) to service_role;

select cron.unschedule('purge-waitlist-attempts');
drop function public.purge_waitlist_attempts();

create function public.purge_rate_limit_attempts()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.rate_limit_attempts where attempted_at < now() - interval '10 minutes';
$$;

revoke execute on function public.purge_rate_limit_attempts() from public, anon, authenticated;

select cron.schedule('purge-rate-limit-attempts', '*/10 * * * *', 'select public.purge_rate_limit_attempts()');
