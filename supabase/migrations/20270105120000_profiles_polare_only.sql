create table public.polare_lookups (
  finder_id uuid not null references public.profiles (id) on delete cascade,
  found_id uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '24 hours',
  primary key (finder_id, found_id)
);

create index polare_lookups_expires_at_idx on public.polare_lookups (expires_at);
create index polare_lookups_found_id_idx on public.polare_lookups (found_id);

alter table public.polare_lookups enable row level security;
revoke all on public.polare_lookups from public, anon, authenticated;

create function public.purge_polare_lookups() returns void
  language sql security definer
  set search_path = public
as $$
  delete from polare_lookups where expires_at <= now();
$$;

revoke execute on function public.purge_polare_lookups() from public, anon, authenticated;

select cron.schedule('purge-polare-lookups', '*/10 * * * *', 'select public.purge_polare_lookups()');

create or replace function public.can_see_profile(p_id uuid) returns boolean
  language sql stable security definer
  set search_path = public
as $$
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
          public.same_age_group(p_id)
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
$$;

revoke execute on function public.can_see_profile(uuid) from public, anon;
grant execute on function public.can_see_profile(uuid) to authenticated;

alter policy "self, friends, chat mates and own age group read profiles"
  on public.profiles rename to "self, polare, chat mates and people beside them read profiles";

create or replace function public.find_polare(p_username text)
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
  with found as (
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
      )
  ), noted as (
    insert into public.polare_lookups (finder_id, found_id)
    select caller, found.id from found
    on conflict (finder_id, found_id) do update set expires_at = excluded.expires_at
  )
  select found.id, found.username, found.display_name, found.avatar_url from found;
end;
$$;

revoke execute on function public.find_polare(text) from public, anon;
grant execute on function public.find_polare(text) to authenticated;
