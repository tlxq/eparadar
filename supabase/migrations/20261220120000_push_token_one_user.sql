create function public.push_token_one_user() returns trigger
  language plpgsql security definer
  set search_path = public
as $$
begin
  delete from push_tokens where token = new.token and user_id <> new.user_id;
  return new;
end;
$$;

revoke execute on function public.push_token_one_user() from public, anon, authenticated;

create trigger push_tokens_one_user
  before insert or update of token, user_id on public.push_tokens
  for each row execute function public.push_token_one_user();

delete from public.push_tokens t
using public.push_tokens newer
where t.token = newer.token
  and t.user_id <> newer.user_id
  and (t.created_at, t.id) < (newer.created_at, newer.id);
