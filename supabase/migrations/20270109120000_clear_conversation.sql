create table public.conversation_clears (
  conversation_id uuid not null,
  user_id uuid not null,
  cleared_at timestamptz not null default now(),
  primary key (conversation_id, user_id),
  foreign key (conversation_id, user_id)
    references public.conversation_members (conversation_id, user_id) on delete cascade
);

alter table public.conversation_clears enable row level security;

revoke all on table public.conversation_clears from public, anon, authenticated;
grant select on table public.conversation_clears to authenticated;

create policy "members read their own clears" on public.conversation_clears
  for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.can_see_message(p_conversation_id uuid, p_created_at timestamptz)
returns boolean
language sql stable security definer
set search_path to 'public'
as $$
  select exists (
    select 1 from conversation_members cm
    left join conversation_clears cc
      on cc.conversation_id = cm.conversation_id and cc.user_id = cm.user_id
    where cm.conversation_id = p_conversation_id
      and cm.user_id = auth.uid()
      and (cm.added_at is null or cm.added_at <= p_created_at)
      and (cc.cleared_at is null or cc.cleared_at < p_created_at)
  );
$$;

create function public.clear_conversation(p_conversation_id uuid)
returns void
language plpgsql security definer
set search_path to 'public'
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;
  if not is_conversation_member(p_conversation_id, caller) then
    raise exception 'Du är inte med i den här chatten.';
  end if;
  if exists (select 1 from conversations where id = p_conversation_id and is_group) then
    raise exception 'Du kan bara radera enskilda chattar.';
  end if;

  insert into conversation_clears (conversation_id, user_id, cleared_at)
  values (p_conversation_id, caller, now())
  on conflict (conversation_id, user_id) do update set cleared_at = excluded.cleared_at;
end;
$$;

revoke execute on function public.clear_conversation(uuid) from public, anon;
grant execute on function public.clear_conversation(uuid) to authenticated;
