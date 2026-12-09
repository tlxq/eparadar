create function public.can_see_owner(owner uuid) returns boolean
  language sql stable
  set search_path = ''
  as $$
  select owner = auth.uid() or public.is_friend(auth.uid(), owner);
$$;

revoke execute on function public.can_see_owner(uuid) from public, anon;
grant execute on function public.can_see_owner(uuid) to authenticated;

alter policy "owner and friends read cars" on public.cars
  using (public.can_see_owner(owner_id));

alter policy "own and friends' checkins are visible" on public.meetup_checkins
  using (public.can_see_owner(user_id));

alter policy "own, friends' and own meetups' interest is visible" on public.meetup_interests
  using (public.can_see_owner(user_id) or exists (
    select 1 from public.meetups m
    where m.id = meetup_interests.meetup_id and m.creator_id = (select auth.uid())
  ));

alter policy "creator and friends see current meetups" on public.meetups
  using (starts_at > now() - interval '1 day' and public.can_see_owner(creator_id));

alter policy "owner and kompisar see live post places" on public.post_places
  using (expires_at > now() and public.can_see_owner(author_id));

alter policy "reactions by me, my kompisar or on my posts are readable" on public.post_reactions
  using (
    exists (select 1 from public.posts p where p.id = post_reactions.post_id)
    and (public.can_see_owner(user_id) or exists (
      select 1 from public.posts p
      where p.id = post_reactions.post_id and p.author_id = (select auth.uid())
    ))
  );

alter policy "authors and friends read posts" on public.posts
  using (public.can_see_owner(author_id));

alter policy "owner and friends read bios" on public.profile_bios
  using (public.can_see_owner(user_id));

alter policy "people see their own and friends' live spots" on public.spots
  using (expires_at > now() and public.can_see_owner(creator_id));
