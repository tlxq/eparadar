alter table public.posts add column edited_at timestamptz;

create function public.posts_guard_edit() returns trigger
  language plpgsql
  set search_path = public
as $$
begin
  if new.author_id is distinct from old.author_id
    or new.created_at is distinct from old.created_at then
    raise exception 'author and created_at of a post cannot change' using errcode = '42501';
  end if;
  if new.body is distinct from old.body then
    new.edited_at := now();
  else
    new.edited_at := old.edited_at;
  end if;
  return new;
end;
$$;

revoke execute on function public.posts_guard_edit() from public, anon, authenticated;

create trigger posts_guard_edit
  before update on public.posts
  for each row execute function public.posts_guard_edit();
