create index friend_code_attempts_attempted_at_idx on public.friend_code_attempts (attempted_at);

create function public.purge_friend_code_attempts()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.friend_code_attempts where attempted_at < now() - interval '24 hours';
$$;

revoke execute on function public.purge_friend_code_attempts() from public, anon, authenticated;

select cron.schedule('purge-friend-code-attempts', '*/10 * * * *', 'select public.purge_friend_code_attempts()');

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
  day_attempts integer;
  caller_is_new boolean;
  new_account_attempts integer;
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;

  delete from friend_code_attempts
  where attempted_at < now() - interval '24 hours';

  select count(*) filter (where attempted_at > now() - interval '10 minutes'), count(*)
  into recent_attempts, day_attempts
  from friend_code_attempts
  where friend_code_attempts.user_id = caller;

  if recent_attempts >= 10 or day_attempts >= 30 then
    raise exception 'För många försök. Vänta några minuter och prova igen.';
  end if;

  select p.created_at > now() - interval '7 days' into caller_is_new
  from profiles p where p.id = caller;

  if coalesce(caller_is_new, true) then
    select count(*) into new_account_attempts
    from friend_code_attempts a
    join profiles p on p.id = a.user_id
    where a.attempted_at > now() - interval '1 hour'
      and p.created_at > now() - interval '7 days';

    if new_account_attempts >= 60 then
      raise exception 'För många försök. Vänta några minuter och prova igen.';
    end if;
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

revoke execute on function public.redeem_friend_code(text) from public, anon;
grant execute on function public.redeem_friend_code(text) to authenticated;
