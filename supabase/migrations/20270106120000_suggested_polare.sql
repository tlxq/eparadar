drop function public.suggested_friends_mutual(integer);
drop function public.suggested_friends_from_meetups();

create function public.suggested_polare()
returns table (id uuid, username text, display_name text, avatar_url text, mutual_count integer)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;

  return query
  with mine as (
    select case when f.user_a = caller then f.user_b else f.user_a end as polare_id
    from public.friendships f
    where f.status = 'accepted' and caller in (f.user_a, f.user_b)
  ), candidates as (
    select case when f.user_a = m.polare_id then f.user_b else f.user_a end as candidate_id,
           count(*)::int as mutual
    from mine m
    join public.friendships f on f.status = 'accepted' and m.polare_id in (f.user_a, f.user_b)
    group by 1
  ), picked as (
    select p.id, p.username, p.display_name, p.avatar_url, c.mutual
    from candidates c
    join public.profiles p on p.id = c.candidate_id
    where c.candidate_id <> caller
      and p.username <> 'user_' || substr(p.id::text, 1, 8)
      and public.same_age_group_pair(caller, p.id)
      and not exists (
        select 1 from public.friendships f
        where f.user_a = least(caller, p.id) and f.user_b = greatest(caller, p.id)
      )
    order by c.mutual desc, p.display_name, p.id
    limit 10
  ), noted as (
    insert into public.polare_lookups (finder_id, found_id)
    select caller, picked.id from picked
    on conflict (finder_id, found_id) do update set expires_at = excluded.expires_at
  )
  select picked.id, picked.username, picked.display_name, picked.avatar_url, picked.mutual
  from picked
  order by picked.mutual desc, picked.display_name, picked.id;
end;
$$;

revoke execute on function public.suggested_polare() from public, anon;
grant execute on function public.suggested_polare() to authenticated;
