alter table public.locations add column sharing_until timestamptz;

create function public.end_timed_sharing() returns trigger
  language plpgsql
  set search_path = public
as $$
begin
  if not new.sharing_enabled then
    new.sharing_until := null;
  elsif new.sharing_until is not null and new.sharing_until <= now() then
    new.sharing_enabled := false;
    new.sharing_until := null;
  elsif new.sharing_until > now() + interval '8 hours 5 minutes' then
    new.sharing_until := now() + interval '8 hours';
  end if;
  return new;
end;
$$;

revoke execute on function public.end_timed_sharing() from public, anon, authenticated;

create trigger locations_end_timed_sharing
  before insert or update on public.locations
  for each row execute function public.end_timed_sharing();

alter policy "owner and friends view fresh shared locations" on public.locations
  using (
    ((select auth.uid()) = user_id)
    or (
      sharing_enabled
      and (sharing_until is null or sharing_until > now())
      and lat is not null
      and updated_at > now() - interval '12 hours'
      and is_friend((select auth.uid()), user_id)
    )
  );

create or replace function public.purge_expired_map_data() returns void
  language plpgsql security definer
  set search_path = public
as $$
begin
  update locations
  set sharing_enabled = false
  where sharing_enabled and sharing_until <= now();

  update locations
  set lat = null, lng = null, heading = null, moving = false
  where lat is not null and updated_at < now() - interval '12 hours';

  update locations
  set status_text = null
  where status_text is not null and status_expires_at < now();

  delete from nearby_presence where seen_at < now() - interval '2 minutes';
  delete from heat_points where seen_at < now() - interval '12 hours';
  delete from spot_photos where expires_at < now();
  delete from spots where expires_at < now();
  delete from meetup_checkins where checked_in_at < now() - interval '12 hours';
  delete from meetups where starts_at < now() - interval '1 day';
end;
$$;

create or replace function public.evening_heat()
  returns table(lat double precision, lng double precision, people integer)
  language sql stable security definer
  set search_path = public
as $$
  select h.cell_lat, h.cell_lng, count(distinct h.user_id)::int
  from heat_points h
  join locations l on l.user_id = h.user_id
  where h.seen_at > now() - interval '6 hours'
    and h.user_id <> auth.uid()
    and l.sharing_enabled
    and (l.sharing_until is null or l.sharing_until > now())
    and is_friend(auth.uid(), h.user_id)
  group by h.cell_lat, h.cell_lng
  having count(distinct h.user_id) >= 2;
$$;
