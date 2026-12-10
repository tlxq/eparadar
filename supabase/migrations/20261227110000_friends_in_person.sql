drop function public.suggested_friends_from_meetups();
drop function public.suggested_friends_mutual(integer);

create or replace function public.current_friend_code(rotate boolean DEFAULT false) RETURNS public.friend_codes
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  caller uuid := auth.uid();
  result friend_codes;
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;

  if not rotate then
    select * into result from friend_codes
    where user_id = caller and expires_at > now() + interval '30 seconds';
    if result.user_id is not null then
      return result;
    end if;
  end if;

  for attempt in 1..5 loop
    begin
      insert into friend_codes (user_id, code, expires_at)
      values (caller, public.generate_friend_code(), now() + interval '5 minutes')
      on conflict (user_id) do update
        set code = excluded.code, expires_at = excluded.expires_at
      returning * into result;
      return result;
    exception when unique_violation then
      if attempt = 5 then
        raise;
      end if;
    end;
  end loop;

  return result;
end;
$$;

revoke execute on function public.current_friend_code(boolean) from public, anon;
grant execute on function public.current_friend_code(boolean) to authenticated;
