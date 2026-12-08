-- Two age groups (15-17 and 18+) cannot find, add or message each other.
-- Existing friendships and conversations are left alone; only new contact is stopped.
create function public.same_age_group_pair(p_a uuid, p_b uuid) returns boolean
  language sql stable security definer
  set search_path = public
  as $$
    select coalesce(
      (select extract(year from current_date)::int - x.birth_year <= 18 from public.user_ages x where x.user_id = p_a)
      = (select extract(year from current_date)::int - y.birth_year <= 18 from public.user_ages y where y.user_id = p_b),
      false
    )
  $$;
revoke execute on function public.same_age_group_pair(uuid, uuid) from public, anon, authenticated;

create function public.same_age_group(p_other uuid) returns boolean
  language sql stable security definer
  set search_path = public
  as $$ select auth.uid() is not null and public.same_age_group_pair(auth.uid(), p_other) $$;
revoke execute on function public.same_age_group(uuid) from public, anon;
grant execute on function public.same_age_group(uuid) to authenticated;

create or replace function public.send_friend_request(target_user_id uuid) RETURNS public.friendships
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  caller uuid := auth.uid();
  existing friendships;
  result friendships;
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;
  if target_user_id = caller then
    raise exception 'Du kan inte lägga till dig själv som vän.';
  end if;

  select * into existing from friendships
  where user_a = least(caller, target_user_id) and user_b = greatest(caller, target_user_id);

  if not (existing.id is not null and existing.status = 'accepted')
     and not public.same_age_group(target_user_id) then
    raise exception 'Det gick inte att kontakta den här personen.';
  end if;

  if existing.id is not null then
    if existing.status = 'accepted' then
      raise exception 'Ni är redan vänner.';
    elsif existing.status = 'blocked' then
      raise exception 'Du kan inte skicka en vänförfrågan just nu.';
    elsif existing.requester_id = caller then
      raise exception 'Vänförfrågan är redan skickad.';
    else
      update friendships set status = 'accepted', responded_at = now()
      where id = existing.id
      returning * into result;
      return result;
    end if;
  end if;

  begin
    insert into friendships (requester_id, addressee_id)
    values (caller, target_user_id)
    returning * into result;
    return result;
  exception when unique_violation then
    update friendships set status = 'accepted', responded_at = now()
    where user_a = least(caller, target_user_id) and user_b = greatest(caller, target_user_id)
      and status = 'pending' and requester_id <> caller
    returning * into result;
    if result.id is null then
      raise exception 'Du kan inte skicka en vänförfrågan just nu.';
    end if;
    return result;
  end;
end;
$$;
create or replace function public.respond_to_friend_request(request_id uuid, accept boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  caller uuid := auth.uid();
  target friendships;
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;

  select * into target from friendships
  where id = request_id and addressee_id = caller and status = 'pending';

  if target.id is null then
    raise exception 'Vänförfrågan hittades inte.';
  end if;

  if accept and not public.same_age_group(target.requester_id) then
    raise exception 'Det gick inte att kontakta den här personen.';
  end if;

  if accept then
    update friendships set status = 'accepted', responded_at = now() where id = request_id;
  else
    delete from friendships where id = request_id;
  end if;
end;
$$;
create or replace function public.create_conversation(other_user_ids uuid[], group_name text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  caller uuid := auth.uid();
  member_ids uuid[];
  existing_id uuid;
  new_id uuid;
  is_group_chat boolean;
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;

  member_ids := array(select distinct unnest(array_append(other_user_ids, caller)));

  if array_length(member_ids, 1) < 2 then
    raise exception 'A conversation needs at least 2 members';
  end if;

  if exists (
    select 1 from unnest(member_ids) as member_id
    where member_id <> caller and not public.is_friend(caller, member_id)
  ) then
    raise exception 'Du kan bara chatta med dina vänner.';
  end if;

  is_group_chat := array_length(member_ids, 1) > 2;

  if not is_group_chat then
    select cm1.conversation_id into existing_id
    from conversation_members cm1
    join conversation_members cm2 on cm2.conversation_id = cm1.conversation_id
    join conversations c on c.id = cm1.conversation_id
    where c.is_group = false
      and cm1.user_id = member_ids[1]
      and cm2.user_id = member_ids[2]
    limit 1;

    if existing_id is not null then
      return existing_id;
    end if;
  end if;

  if exists (
    select 1 from unnest(member_ids) as member_id
    where member_id <> caller and not public.same_age_group(member_id)
  ) then
    raise exception 'Det gick inte att kontakta den här personen.';
  end if;

  insert into conversations (is_group, name)
  values (is_group_chat, group_name)
  returning id into new_id;

  insert into conversation_members (conversation_id, user_id, role)
  select new_id, member_id, case when is_group_chat and member_id = caller then 'admin' else 'member' end
  from unnest(member_ids) as member_id;

  return new_id;
end;
$$;
create or replace function public.add_conversation_members(p_conversation_id uuid, p_user_ids uuid[]) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  caller uuid := auth.uid();
  new_ids uuid[];
  added integer;
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;
  if not is_group_member(p_conversation_id, caller) then
    raise exception 'Du är inte med i den här gruppen.';
  end if;

  new_ids := array(
    select distinct n.uid from unnest(coalesce(p_user_ids, '{}'::uuid[])) as n(uid)
    where n.uid is not null
      and n.uid <> caller
      and not exists (
        select 1 from conversation_members cm
        where cm.conversation_id = p_conversation_id and cm.user_id = n.uid
      )
  );

  if coalesce(array_length(new_ids, 1), 0) = 0 then
    raise exception 'Välj minst en kompis som inte redan är med.';
  end if;

  if exists (select 1 from unnest(new_ids) as n(uid) where not is_friend(caller, n.uid)) then
    raise exception 'Du kan bara lägga till dina kompisar.';
  end if;

  if exists (
    select 1
    from unnest(new_ids) as n(uid)
    join conversation_members cm on cm.conversation_id = p_conversation_id
    where not public.same_age_group_pair(n.uid, cm.user_id)
  ) then
    raise exception 'Det gick inte att kontakta den här personen.';
  end if;

  if exists (
    select 1
    from unnest(new_ids) as n(uid)
    join conversation_members cm on cm.conversation_id = p_conversation_id
    join friendships f
      on f.user_a = least(n.uid, cm.user_id) and f.user_b = greatest(n.uid, cm.user_id)
    where f.status = 'blocked'
  ) then
    raise exception 'Någon av dem du valde kan inte läggas till i gruppen.';
  end if;

  insert into conversation_members (conversation_id, user_id, role, added_at, last_read_at)
  select p_conversation_id, n.uid, 'member', now(), now()
  from unnest(new_ids) as n(uid);

  get diagnostics added = row_count;
  return added;
end;
$$;
create or replace function public.scan_nearby(p_lat double precision, p_lng double precision) RETURNS TABLE(user_id uuid, username text, display_name text, avatar_url text, request_state text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'Ogiltig position.';
  end if;

  delete from nearby_presence np where np.seen_at < now() - interval '2 minutes';

  insert into nearby_presence (user_id, lat, lng, seen_at)
  values (caller, p_lat, p_lng, now())
  on conflict on constraint nearby_presence_pkey do update
    set lat = excluded.lat, lng = excluded.lng, seen_at = excluded.seen_at;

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
    and public.same_age_group(np.user_id)
    and np.seen_at > now() - interval '20 seconds'
    and np.lat between p_lat - 0.002 and p_lat + 0.002
    and 6371000 * acos(least(1, greatest(-1,
      cos(radians(p_lat)) * cos(radians(np.lat)) * cos(radians(np.lng) - radians(p_lng))
      + sin(radians(p_lat)) * sin(radians(np.lat))
    ))) <= 100
    and (f.id is null or f.status = 'pending')
  order by p.display_name
  limit 30;
end;
$$;
create or replace function public.suggested_friends_from_meetups() RETURNS TABLE(user_id uuid, username text, display_name text, avatar_url text, shared_meetup_count integer, last_meetup_id uuid, last_meetup_title text, last_checked_in_at timestamp with time zone)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  with my_meetups as (
    select meetup_id from meetup_checkins where user_id = auth.uid()
  ),
  co_attendees as (
    select mc.user_id, mc.meetup_id, mc.checked_in_at
    from meetup_checkins mc
    join my_meetups mm on mm.meetup_id = mc.meetup_id
    where mc.user_id <> auth.uid()
  )
  select
    p.id,
    p.username,
    p.display_name,
    p.avatar_url,
    count(distinct ca.meetup_id)::int,
    (array_agg(ca.meetup_id order by ca.checked_in_at desc))[1],
    (array_agg(m.title order by ca.checked_in_at desc))[1],
    max(ca.checked_in_at)
  from co_attendees ca
  join profiles p on p.id = ca.user_id
  join meetups m on m.id = ca.meetup_id
  where not public.has_any_friendship_row(auth.uid(), ca.user_id)
    and public.same_age_group(ca.user_id)
  group by p.id, p.username, p.display_name, p.avatar_url
  order by max(ca.checked_in_at) desc
  limit 30;
$$;
create or replace function public.suggested_friends_mutual(p_limit integer DEFAULT 30) RETURNS TABLE(user_id uuid, username text, display_name text, avatar_url text, mutual_friend_count integer)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  with my_friends as (
    select case when requester_id = auth.uid() then addressee_id else requester_id end as friend_id
    from friendships
    where status = 'accepted' and (requester_id = auth.uid() or addressee_id = auth.uid())
  ),
  friends_of_friends as (
    select case when f.requester_id = mf.friend_id then f.addressee_id else f.requester_id end as candidate_id
    from friendships f
    join my_friends mf on mf.friend_id in (f.requester_id, f.addressee_id)
    where f.status = 'accepted'
  )
  select
    p.id,
    p.username,
    p.display_name,
    p.avatar_url,
    count(*)::int
  from friends_of_friends fof
  join profiles p on p.id = fof.candidate_id
  where fof.candidate_id <> auth.uid()
    and fof.candidate_id not in (select friend_id from my_friends)
    and not public.has_any_friendship_row(auth.uid(), fof.candidate_id)
    and public.same_age_group(fof.candidate_id)
  group by p.id, p.username, p.display_name, p.avatar_url
  order by count(*) desc
  limit p_limit;
$$;

create or replace function public.redeem_friend_code(friend_code text) RETURNS TABLE(outcome text, user_id uuid, display_name text, avatar_url text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  caller uuid := auth.uid();
  normalized text := upper(regexp_replace(coalesce(friend_code, ''), '[^A-Za-z0-9]', '', 'g'));
  owner uuid;
  existing friendships;
  sent friendships;
  recent_attempts integer;
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;

  delete from friend_code_attempts
  where friend_code_attempts.user_id = caller and attempted_at < now() - interval '1 hour';

  select count(*) into recent_attempts from friend_code_attempts
  where friend_code_attempts.user_id = caller and attempted_at > now() - interval '10 minutes';

  if recent_attempts >= 10 then
    raise exception 'För många försök. Vänta några minuter och prova igen.';
  end if;

  insert into friend_code_attempts (user_id) values (caller);

  select fc.user_id into owner from friend_codes fc
  where fc.code = normalized and fc.expires_at > now();

  if owner is null then
    outcome := 'invalid';
    return next;
    return;
  end if;

  if owner = caller then
    outcome := 'own_code';
    return next;
    return;
  end if;

  select * into existing from friendships
  where user_a = least(caller, owner) and user_b = greatest(caller, owner);

  if not (existing.id is not null and existing.status = 'accepted')
     and not public.same_age_group(owner) then
    outcome := 'invalid';
    return next;
    return;
  end if;

  if existing.id is not null and existing.status = 'blocked' then
    outcome := 'invalid';
    return next;
    return;
  end if;

  if existing.id is not null and existing.status = 'accepted' then
    outcome := 'already_friends';
  elsif existing.id is not null and existing.requester_id = caller then
    outcome := 'already_sent';
  else
    sent := public.send_friend_request(owner);
    outcome := case when sent.status = 'accepted' then 'accepted' else 'sent' end;
  end if;

  select p.id, p.display_name, p.avatar_url
  into user_id, display_name, avatar_url
  from profiles p where p.id = owner;

  return next;
end;
$$;
