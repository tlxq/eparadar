alter policy "owner and friends view fresh shared locations" on public.locations
  using (
    ((select auth.uid()) = user_id)
    or (
      sharing_enabled
      and (sharing_until is null or sharing_until > now())
      and lat is not null
      and updated_at > now() - interval '12 hours'
      and (status_text is null or status_expires_at > now())
      and is_friend((select auth.uid()), user_id)
    )
  );

create index locations_status_expires_idx on public.locations (status_expires_at) where status_text is not null;

create function public.clear_expired_status() returns void
  language sql security definer
  set search_path = public
as $$
  update locations set status_text = null
  where status_text is not null and status_expires_at <= now();
$$;

revoke execute on function public.clear_expired_status() from public, anon, authenticated;

select cron.schedule('clear-expired-status', '* * * * *', 'select public.clear_expired_status()');
