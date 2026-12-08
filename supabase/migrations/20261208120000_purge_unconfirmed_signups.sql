create function public.purge_unconfirmed_signups()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users
  where email_confirmed_at is null
    and created_at < now() - interval '7 days';
$$;

revoke execute on function public.purge_unconfirmed_signups() from public, anon, authenticated;

select cron.schedule('purge-unconfirmed-signups', '23 3 * * *', 'select public.purge_unconfirmed_signups()');
