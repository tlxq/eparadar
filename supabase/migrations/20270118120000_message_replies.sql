alter table public.messages add column reply_to_id uuid;

alter table public.messages
  add constraint messages_conversation_id_id_key unique (conversation_id, id);

alter table public.messages
  add constraint messages_reply_to_fkey
  foreign key (conversation_id, reply_to_id)
  references public.messages (conversation_id, id)
  on delete set null (reply_to_id);

alter table public.messages
  add constraint messages_reply_not_self check (reply_to_id is null or reply_to_id <> id);

create index messages_conversation_id_reply_to_id_idx on public.messages (conversation_id, reply_to_id);

create function private.can_reply_to(p_conversation_id uuid, p_reply_to_id uuid) returns boolean
  language sql stable security definer
  set search_path to 'public', 'private'
as $$
  select p_reply_to_id is null or exists (
    select 1 from messages m
    where m.id = p_reply_to_id
      and m.conversation_id = p_conversation_id
      and private.can_see_message(m.conversation_id, m.created_at)
      and (m.sender_id = auth.uid() or not private.is_blocked_by_me(m.sender_id))
  );
$$;

revoke execute on function private.can_reply_to(uuid, uuid) from public, anon;
grant execute on function private.can_reply_to(uuid, uuid) to authenticated;

create policy "replies must target a message the sender can see" on public.messages
  as restrictive for insert to authenticated
  with check (private.can_reply_to(conversation_id, reply_to_id));
