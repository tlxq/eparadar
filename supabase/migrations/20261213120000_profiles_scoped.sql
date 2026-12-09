create function public.can_see_profile(p_id uuid) returns boolean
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
        public.same_age_group(p_id)
        or exists (
          select 1 from friendships f
          where f.user_a = least(auth.uid(), p_id)
            and f.user_b = greatest(auth.uid(), p_id)
        )
        or exists (
          select 1 from conversation_members a
          join conversation_members b on b.conversation_id = a.conversation_id
          where a.user_id = auth.uid() and b.user_id = p_id
        )
      )
    )
  )
$$;

revoke execute on function public.can_see_profile(uuid) from public, anon;
grant execute on function public.can_see_profile(uuid) to authenticated;

drop policy "profiles are readable by everyone" on public.profiles;

create policy "self, friends, chat mates and own age group read profiles"
  on public.profiles for select to authenticated
  using (public.can_see_profile(id));
