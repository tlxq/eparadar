create table public.age_refusals (
  email_hash text primary key,
  created_at timestamptz not null default now()
);
alter table public.age_refusals enable row level security;
revoke all on table public.age_refusals from public, anon, authenticated;

revoke all on table public.user_ages from anon;
revoke update, delete on table public.user_ages from authenticated;

create function public.hash_email(p_email text) returns text
  language sql immutable
  set search_path = public
  as $$ select encode(sha256(convert_to(lower(btrim(p_email)), 'utf8')), 'hex') $$;
revoke execute on function public.hash_email(text) from public, anon, authenticated;

create function public.check_minimum_age(p_birth_date date) returns boolean
  language sql immutable
  set search_path = public
  as $$
    select p_birth_date is not null
      and p_birth_date >= date '1900-01-01'
      and p_birth_date <= (current_date - interval '15 years')::date
  $$;
revoke execute on function public.check_minimum_age(date) from public, anon, authenticated;

create function public.check_sign_up_age(p_email text, p_birth_date date) returns boolean
  language plpgsql security definer
  set search_path = public
  as $$
begin
  if p_email is null or btrim(p_email) = '' then
    raise exception 'Fyll i din e-post.';
  end if;
  if p_birth_date is null or p_birth_date < date '1900-01-01' or p_birth_date > current_date then
    raise exception 'Fyll i ett giltigt födelsedatum.';
  end if;
  return public.check_minimum_age(p_birth_date);
end;
$$;
revoke execute on function public.check_sign_up_age(text, date) from public, anon, authenticated;
grant execute on function public.check_sign_up_age(text, date) to service_role;

create function public.set_my_birth_date(p_birth_date date) returns boolean
  language plpgsql security definer
  set search_path = public
  as $$
declare
  me uuid := auth.uid();
  mail text;
begin
  if me is null then
    raise exception 'Inte inloggad.';
  end if;
  if p_birth_date is null or p_birth_date < date '1900-01-01' or p_birth_date > current_date then
    raise exception 'Fyll i ett giltigt födelsedatum.';
  end if;
  if exists (select 1 from public.user_ages where user_id = me) then
    return true;
  end if;
  select email into mail from auth.users where id = me;
  if mail is not null and exists (
    select 1 from public.age_refusals where email_hash = public.hash_email(mail)
  ) then
    return false;
  end if;
  if not public.check_minimum_age(p_birth_date) then
    if mail is not null then
      insert into public.age_refusals (email_hash) values (public.hash_email(mail))
      on conflict do nothing;
    end if;
    return false;
  end if;
  insert into public.user_ages (user_id, birth_year)
  values (me, extract(year from p_birth_date)::smallint);
  return true;
end;
$$;
revoke execute on function public.set_my_birth_date(date) from public, anon;
grant execute on function public.set_my_birth_date(date) to authenticated;

create or replace function public.handle_new_user() returns trigger
  language plpgsql security definer
  set search_path = public
  as $_$
declare
  birth_text text := new.raw_user_meta_data->>'birth_date';
  year_text text := new.raw_user_meta_data->>'birth_year';
  birth date;
  birth_year smallint;
begin
  if new.raw_user_meta_data ? 'username' then
    if coalesce(birth_text, '') ~ '^\d{4}-\d{2}-\d{2}$' then
      birth := birth_text::date;
      if not public.check_minimum_age(birth) then
        raise exception 'Du måste vara minst 15 år för att använda epaRadar.'
          using errcode = 'check_violation';
      end if;
      birth_year := extract(year from birth)::smallint;
    elsif coalesce(year_text, '') ~ '^\d{4}$' then
      birth_year := year_text::smallint;
      if birth_year < 1900 or birth_year > extract(year from now())::int - 15 then
        raise exception 'Du måste vara minst 15 år för att använda epaRadar.'
          using errcode = 'check_violation';
      end if;
    else
      raise exception 'Fyll i ditt födelsedatum.';
    end if;
  end if;

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', 'user_' || substr(new.id::text, 1, 8)),
    coalesce(new.raw_user_meta_data->>'display_name', 'Ny användare')
  );

  if birth_year is not null then
    insert into public.user_ages (user_id, birth_year) values (new.id, birth_year);
  end if;

  update auth.users
  set raw_user_meta_data = raw_user_meta_data - 'birth_date' - 'birth_year'
  where id = new.id;

  return new;
end;
$_$;
