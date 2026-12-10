alter policy "own and friends' checkins are visible" on public.meetup_checkins
  using (
    checked_in_at > now() - interval '12 hours'
    and public.can_see_owner(user_id)
  );
