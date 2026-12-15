update public.locations
set sharing_enabled = false
where sharing_until is not null;

drop trigger locations_end_timed_sharing on public.locations;
drop function public.end_timed_sharing();

alter table public.locations add column hidden_until timestamptz;
update public.locations set sharing_until = null;

create function public.apply_hiding() returns trigger
  language plpgsql
  set search_path = public
as $$
begin
  new.sharing_until := null;
  if not new.sharing_enabled or new.hidden_until <= now() then
    new.hidden_until := null;
  end if;
  if new.hidden_until is not null then
    new.lat := null;
    new.lng := null;
    new.heading := null;
    new.moving := false;
  end if;
  return new;
end;
$$;

revoke execute on function public.apply_hiding() from public, anon, authenticated;

create trigger locations_apply_hiding
  before insert or update on public.locations
  for each row execute function public.apply_hiding();

create or replace function public.record_heat_point() returns trigger
  language plpgsql security definer
  set search_path = public
as $$
begin
  if not new.sharing_enabled or new.hidden_until > now() then
    delete from heat_points where user_id = new.user_id;
  elsif new.lat is not null and new.lng is not null then
    insert into heat_points (user_id, cell_lat, cell_lng, seen_at)
    values (new.user_id, round(new.lat / 0.003) * 0.003, round(new.lng / 0.003) * 0.003, now())
    on conflict (user_id, cell_lat, cell_lng) do update set seen_at = excluded.seen_at;
  end if;
  return null;
end;
$$;

drop trigger locations_record_heat on public.locations;
create trigger locations_record_heat
  after insert or update of lat, lng, sharing_enabled, hidden_until on public.locations
  for each row execute function public.record_heat_point();

alter policy "owner and friends view fresh shared locations" on public.locations
  using (
    ((select auth.uid()) = user_id)
    or (
      sharing_enabled
      and (hidden_until is null or hidden_until <= now())
      and lat is not null
      and updated_at > now() - interval '8 hours'
      and (status_text is null or status_expires_at > now())
      and is_friend((select auth.uid()), user_id)
    )
  );

create or replace function public.purge_expired_map_data() returns void
  language plpgsql security definer
  set search_path = public
as $$
begin
  update locations
  set hidden_until = null
  where hidden_until <= now();

  update locations
  set lat = null, lng = null, heading = null, moving = false
  where lat is not null and updated_at < now() - interval '8 hours';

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
    and (l.hidden_until is null or l.hidden_until <= now())
    and is_friend(auth.uid(), h.user_id)
  group by h.cell_lat, h.cell_lng
  having count(distinct h.user_id) >= 2;
$$;
