create function public.find_polare(p_username text)
returns table (id uuid, username text, display_name text, avatar_url text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  wanted text := lower(regexp_replace(btrim(coalesce(p_username, '')), '^@', ''));
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;

  if public.hit_rate_limit('find-polare', caller::text, 10) then
    raise exception 'Du har sökt för många gånger. Vänta en stund och testa igen.';
  end if;

  return query
  select p.id, p.username, p.display_name, p.avatar_url
  from public.profiles p
  where p.username = wanted
    and p.id <> caller
    and p.username <> 'user_' || substr(p.id::text, 1, 8)
    and public.same_age_group_pair(caller, p.id)
    and not exists (
      select 1 from public.friendships f
      where f.user_a = least(caller, p.id) and f.user_b = greatest(caller, p.id)
        and f.status = 'blocked'
    );
end;
$$;

revoke execute on function public.find_polare(text) from public, anon;
grant execute on function public.find_polare(text) to authenticated;
