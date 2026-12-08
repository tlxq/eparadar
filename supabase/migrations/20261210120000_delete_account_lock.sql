create table public.delete_account_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  attempted_at timestamptz not null default now()
);

create index delete_account_attempts_user_time_idx on public.delete_account_attempts (user_id, attempted_at);

alter table public.delete_account_attempts enable row level security;

revoke all on table public.delete_account_attempts from public, anon, authenticated;

create function public.delete_account_attempt(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent int;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  delete from public.delete_account_attempts where attempted_at < now() - interval '15 minutes';

  select count(*) into recent from public.delete_account_attempts
  where user_id = p_user_id;

  if recent >= 5 then
    return false;
  end if;

  insert into public.delete_account_attempts (user_id) values (p_user_id);
  return true;
end;
$$;

revoke execute on function public.delete_account_attempt(uuid) from public, anon, authenticated;
grant execute on function public.delete_account_attempt(uuid) to service_role;

create function public.clear_delete_account_attempts(p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.delete_account_attempts where user_id = p_user_id;
$$;

revoke execute on function public.clear_delete_account_attempts(uuid) from public, anon, authenticated;
grant execute on function public.clear_delete_account_attempts(uuid) to service_role;

create function public.purge_delete_account_attempts()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.delete_account_attempts where attempted_at < now() - interval '15 minutes';
$$;

revoke execute on function public.purge_delete_account_attempts() from public, anon, authenticated;
grant execute on function public.purge_delete_account_attempts() to service_role;

select cron.schedule('purge-delete-account-attempts', '*/10 * * * *', 'select public.purge_delete_account_attempts()');
