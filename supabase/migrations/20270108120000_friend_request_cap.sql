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
    raise exception 'Du kan inte lägga till dig själv som polare.';
  end if;

  select * into existing from friendships
  where user_a = least(caller, target_user_id) and user_b = greatest(caller, target_user_id);

  if not (existing.id is not null and existing.status = 'accepted')
     and not public.same_age_group(target_user_id) then
    raise exception 'Kunde inte kontakta den här personen.';
  end if;

  if existing.id is not null then
    if existing.status = 'accepted' then
      raise exception 'Ni är redan polare.';
    elsif existing.status = 'blocked' then
      raise exception 'Kunde inte skicka förfrågan.';
    elsif existing.requester_id = caller then
      raise exception 'Förfrågan är redan skickad.';
    else
      update friendships set status = 'accepted', responded_at = now()
      where id = existing.id
      returning * into result;
      return result;
    end if;
  end if;

  if public.hit_rate_limit('friend-request', caller::text, 20) then
    raise exception 'Du har skickat många förfrågningar. Vänta en stund och testa igen.';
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
      raise exception 'Kunde inte skicka förfrågan.';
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
    raise exception 'Förfrågan hittades inte.';
  end if;

  if accept and not public.same_age_group(target.requester_id) then
    raise exception 'Kunde inte kontakta den här personen.';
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
    raise exception 'Du kan bara chatta med dina polare.';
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
    raise exception 'Kunde inte kontakta den här personen.';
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
    raise exception 'Välj minst en polare som inte redan är med.';
  end if;

  if exists (select 1 from unnest(new_ids) as n(uid) where not is_friend(caller, n.uid)) then
    raise exception 'Du kan bara lägga till dina polare.';
  end if;

  if exists (
    select 1
    from unnest(new_ids) as n(uid)
    join conversation_members cm on cm.conversation_id = p_conversation_id
    where not public.same_age_group_pair(n.uid, cm.user_id)
  ) then
    raise exception 'Kunde inte kontakta den här personen.';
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