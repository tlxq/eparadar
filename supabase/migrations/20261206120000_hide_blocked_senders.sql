create function public.is_blocked_by_me(p_user_id uuid) returns boolean
    language sql stable security definer
    set search_path to 'public'
    as $$
  select auth.uid() is not null
    and exists (
      select 1 from friendships f
      where f.user_a = least(auth.uid(), p_user_id)
        and f.user_b = greatest(auth.uid(), p_user_id)
        and f.status = 'blocked'
        and f.blocked_by = auth.uid()
    );
$$;

revoke execute on function public.is_blocked_by_me(uuid) from public, anon;
grant execute on function public.is_blocked_by_me(uuid) to authenticated;

drop policy "members can view messages" on public.messages;
create policy "members can view messages" on public.messages for select to authenticated
  using (
    public.can_see_message(conversation_id, created_at)
    and (sender_id = (select auth.uid()) or not public.is_blocked_by_me(sender_id))
  );

drop policy "members can view reactions in their conversations" on public.message_reactions;
create policy "members can view reactions in their conversations" on public.message_reactions
  for select to authenticated
  using (
    not public.is_blocked_by_me(user_id)
    and exists (
      select 1 from public.messages m
      where m.id = message_reactions.message_id
        and public.is_conversation_member(m.conversation_id, (select auth.uid()))
    )
  );
