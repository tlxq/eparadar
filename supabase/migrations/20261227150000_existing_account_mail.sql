create function public.claim_existing_account_mail(p_email text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  email_value text := lower(btrim(coalesce(p_email, '')));
begin
  if email_value = '' then
    return false;
  end if;
  if not exists (
    select 1 from auth.users
    where lower(email) = email_value
      and email_confirmed_at is not null
      and deleted_at is null
  ) then
    return false;
  end if;
  return not public.hit_rate_limit('existing-account-mail', email_value, 1);
end;
$$;

revoke execute on function public.claim_existing_account_mail(text) from public, anon, authenticated;
grant execute on function public.claim_existing_account_mail(text) to service_role;
