create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

alter function public.can_see_message(p_conversation_id uuid, p_created_at timestamp with time zone) set schema private;
alter function public.can_see_profile(p_id uuid) set schema private;
alter function public.has_any_friendship_row(a uuid, b uuid) set schema private;
alter function public.is_blocked_between(a uuid, b uuid) set schema private;
alter function public.is_blocked_by_me(p_user_id uuid) set schema private;
alter function public.is_blocked_direct_chat(p_conversation_id uuid, p_user_id uuid) set schema private;
alter function public.is_conversation_member(conversation_id uuid, user_id uuid) set schema private;
alter function public.is_friend(a uuid, b uuid) set schema private;
alter function public.is_group_member(p_conversation_id uuid, p_user_id uuid) set schema private;
alter function public.meetup_here_now_count(p_meetup_id uuid) set schema private;
alter function public.meetup_interest_count(p_meetup_id uuid) set schema private;
alter function public.same_age_group(p_other uuid) set schema private;
alter function public.storage_upload_allowed(p_bucket text, p_name text) set schema private;
CREATE OR REPLACE FUNCTION public.can_see_owner(owner uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select owner = auth.uid() or private.is_friend(auth.uid(), owner);
$function$
;
CREATE OR REPLACE FUNCTION private.can_see_profile(p_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select auth.uid() is not null and (
    p_id = auth.uid()
    or public.is_admin()
    or (
      not exists (
        select 1 from friendships f
        where f.user_a = least(auth.uid(), p_id)
          and f.user_b = greatest(auth.uid(), p_id)
          and f.status = 'blocked'
          and f.blocked_by = p_id
      )
      and (
        exists (
          select 1 from friendships f
          where f.user_a = least(auth.uid(), p_id)
            and f.user_b = greatest(auth.uid(), p_id)
        )
        or exists (
          select 1 from polare_lookups l
          where l.finder_id = auth.uid() and l.found_id = p_id and l.expires_at > now()
        )
        or exists (
          select 1 from conversation_members a
          join conversation_members b on b.conversation_id = a.conversation_id
          where a.user_id = auth.uid() and b.user_id = p_id
        )
        or (
          private.same_age_group(p_id)
          and (
            exists (
              select 1 from post_comments c
              join posts p on p.id = c.post_id
              where c.author_id = p_id
                and public.can_see_owner(p.author_id)
            )
            or exists (
              select 1 from post_reactions r
              join posts p on p.id = r.post_id
              where r.user_id = p_id
                and public.can_see_owner(p.author_id)
            )
            or exists (
              select 1 from messages m
              join conversation_members me on me.conversation_id = m.conversation_id
              where m.sender_id = p_id and me.user_id = auth.uid()
            )
            or exists (
              select 1 from spot_photos sp
              join spots s on s.id = sp.spot_id
              where sp.author_id = p_id
                and sp.expires_at > now()
                and s.expires_at > now()
                and public.can_see_owner(s.creator_id)
            )
          )
        )
      )
    )
  )
$function$
;
CREATE OR REPLACE FUNCTION public.create_conversation(other_user_ids uuid[], group_name text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    where member_id <> caller and not private.is_friend(caller, member_id)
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
    where member_id <> caller and not private.same_age_group(member_id)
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
$function$
;
CREATE OR REPLACE FUNCTION public.mutual_friends(p_user_id uuid)
 RETURNS TABLE(id uuid, username text, display_name text, avatar_url text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Du måste vara inloggad.';
  end if;

  if p_user_id = me or not private.is_friend(me, p_user_id) then
    return;
  end if;

  return query
  with mine as (
    select case when f.requester_id = me then f.addressee_id else f.requester_id end as friend_id
    from friendships f
    where f.status = 'accepted' and me in (f.requester_id, f.addressee_id)
  ),
  theirs as (
    select case when f.requester_id = p_user_id then f.addressee_id else f.requester_id end as friend_id
    from friendships f
    where f.status = 'accepted' and p_user_id in (f.requester_id, f.addressee_id)
  )
  select p.id, p.username, p.display_name, p.avatar_url
  from mine
  join theirs on theirs.friend_id = mine.friend_id
  join profiles p on p.id = mine.friend_id
  order by p.display_name;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.respond_to_friend_request(request_id uuid, accept boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

  if accept and not private.same_age_group(target.requester_id) then
    raise exception 'Kunde inte kontakta den här personen.';
  end if;

  if accept then
    update friendships set status = 'accepted', responded_at = now() where id = request_id;
  else
    delete from friendships where id = request_id;
  end if;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.send_friend_request(target_user_id uuid)
 RETURNS friendships
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
     and not private.same_age_group(target_user_id) then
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
$function$
;
alter function public.add_conversation_members(p_conversation_id uuid, p_user_ids uuid[]) set search_path = public, private;
alter function public.answer_meetup_invite(p_meetup_id uuid, p_going boolean) set search_path = public, private;
alter function public.check_in_at_meetup(p_meetup_id uuid, p_lat double precision, p_lng double precision) set search_path = public, private;
alter function public.clear_conversation(p_conversation_id uuid) set search_path = public, private;
alter function public.evening_heat() set search_path = public, private;
alter function public.invite_to_meetup(p_meetup_id uuid, p_invitee_ids uuid[]) set search_path = public, private;
alter function private.meetup_here_now_count(p_meetup_id uuid) set search_path = public, private;
alter function private.meetup_interest_count(p_meetup_id uuid) set search_path = public, private;
alter function public.rename_conversation(p_conversation_id uuid, p_name text) set search_path = public, private;
alter function public.set_conversation_mute(p_conversation_id uuid, p_until timestamp with time zone) set search_path = public, private;
alter function public.set_group_avatar(p_conversation_id uuid, p_path text) set search_path = public, private;
alter function public.toggle_reaction(p_message_id uuid, p_emoji text) set search_path = public, private;
alter function public.vote_on_warning(p_spot_id uuid, p_gone boolean) set search_path = public, private;
alter function public.warning_votes(p_spot_id uuid) set search_path = public, private;
