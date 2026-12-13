alter table public.nearby_presence add column open boolean not null default true;

create function public.metres_between(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision
language sql
immutable
set search_path = ''
as $$
  select 6371000 * acos(least(1, greatest(-1,
    cos(radians(lat1)) * cos(radians(lat2)) * cos(radians(lng2) - radians(lng1))
    + sin(radians(lat1)) * sin(radians(lat2))
  )));
$$;

revoke execute on function public.metres_between(double precision, double precision, double precision, double precision) from public, anon, authenticated;

create or replace function public.leave_nearby() returns void
  language sql security definer
  set search_path to 'public'
  as $$
  update nearby_presence set open = false where user_id = auth.uid();
$$;

create or replace function public.scan_nearby(p_lat double precision, p_lng double precision) returns table(user_id uuid, username text, display_name text, avatar_url text, request_state text)
  language plpgsql security definer
  set search_path to 'public'
  as $$
declare
  caller uuid := auth.uid();
  last_seen nearby_presence%rowtype;
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'Ogiltig position.';
  end if;

  if public.hit_rate_limit('nearby-scan', caller::text, 150) then
    return;
  end if;

  delete from nearby_presence np where np.seen_at < now() - interval '2 minutes';

  select * into last_seen from nearby_presence np where np.user_id = caller;
  if found and public.metres_between(last_seen.lat, last_seen.lng, p_lat, p_lng)
      > 100 + 30 * extract(epoch from now() - last_seen.seen_at) then
    return;
  end if;

  insert into nearby_presence (user_id, lat, lng, seen_at, open)
  values (caller, p_lat, p_lng, now(), true)
  on conflict on constraint nearby_presence_pkey do update
    set lat = excluded.lat, lng = excluded.lng, seen_at = excluded.seen_at, open = true;

  return query
  select
    p.id,
    p.username,
    p.display_name,
    p.avatar_url,
    case
      when f.id is null then 'none'
      when f.requester_id = caller then 'sent'
      else 'received'
    end
  from nearby_presence np
  join profiles p on p.id = np.user_id
  left join friendships f
    on f.user_a = least(caller, np.user_id) and f.user_b = greatest(caller, np.user_id)
  where np.user_id <> caller
    and np.open
    and public.same_age_group(np.user_id)
    and np.seen_at > now() - interval '20 seconds'
    and np.lat between p_lat - 0.002 and p_lat + 0.002
    and public.metres_between(p_lat, p_lng, np.lat, np.lng) <= 100
    and (f.id is null or f.status = 'pending')
  order by p.display_name
  limit 30;
end;
$$;
