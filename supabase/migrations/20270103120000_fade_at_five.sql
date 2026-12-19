create function public.fade_at(t timestamptz) returns timestamptz
  language sql immutable
  set search_path = public
as $$
  select (date_trunc('day', (t at time zone 'Europe/Stockholm') - interval '5 hours')
          + interval '1 day 5 hours') at time zone 'Europe/Stockholm';
$$;

revoke execute on function public.fade_at(timestamptz) from public, anon;
grant execute on function public.fade_at(timestamptz) to authenticated;

create or replace function public.set_status_expiry() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status_text is null then
    new.status_expires_at := null;
    new.status_set_at := null;
  elsif tg_op = 'INSERT'
    or new.status_text is distinct from old.status_text
    or new.status_expires_at is distinct from old.status_expires_at then
    new.status_text := btrim(new.status_text);
    new.status_set_at := now();
    new.status_expires_at := fade_at(now());
  else
    new.status_set_at := old.status_set_at;
  end if;
  return new;
end;
$$;

create or replace function public.set_spot_expiry() returns trigger
  language plpgsql
  set search_path = public
as $$
begin
  new.created_at := now();
  new.visibility := 'friends';
  if new.kind = 'varning' then
    new.expires_at := new.created_at + interval '2 hours';
  else
    new.expires_at := fade_at(new.created_at);
  end if;
  return new;
end;
$$;

create or replace function public.set_spot_photo_expiry() returns trigger
  language plpgsql
  set search_path = public
as $$
begin
  new.created_at := now();
  new.expires_at := fade_at(now());
  return new;
end;
$$;

create or replace function public.set_post_place_expiry() returns trigger
  language plpgsql
  set search_path = public
as $$
begin
  new.created_at := now();
  new.expires_at := fade_at(now());
  if exists (
    select 1 from locations l where l.user_id = new.author_id and l.approximate_enabled
  ) then
    new.lat := round((new.lat / 0.003)::numeric) * 0.003;
    new.lng := round((new.lng / 0.003)::numeric) * 0.003;
  end if;
  return new;
end;
$$;

update public.spots
set expires_at = fade_at(created_at)
where kind <> 'varning' and expires_at > fade_at(created_at);

update public.spot_photos
set expires_at = fade_at(created_at)
where expires_at > fade_at(created_at);

update public.post_places
set expires_at = fade_at(created_at)
where expires_at > fade_at(created_at);

alter policy "owner and friends view fresh shared locations" on public.locations
  using (
    ((select auth.uid()) = user_id)
    or (
      sharing_enabled
      and (hidden_until is null or hidden_until <= now())
      and lat is not null
      and updated_at > now() - interval '8 hours'
      and fade_at(updated_at) > now()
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
  where lat is not null
    and (updated_at < now() - interval '8 hours' or fade_at(updated_at) <= now());

  update locations
  set status_text = null
  where status_text is not null and status_expires_at < now();

  delete from nearby_presence where seen_at < now() - interval '2 minutes';
  delete from heat_points
  where seen_at < now() - interval '12 hours' or fade_at(seen_at) <= now();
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
    and fade_at(h.seen_at) > now()
    and h.user_id <> auth.uid()
    and l.sharing_enabled
    and (l.hidden_until is null or l.hidden_until <= now())
    and is_friend(auth.uid(), h.user_id)
  group by h.cell_lat, h.cell_lng
  having count(distinct h.user_id) >= 2;
$$;
