drop policy "anyone can record their own events" on public.analytics_events;

create policy "users record their own events" on public.analytics_events
  for insert to authenticated
  with check (user_id = (select auth.uid()));
