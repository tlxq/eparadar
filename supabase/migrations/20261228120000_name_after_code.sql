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
  if new.raw_user_meta_data ?| array['username', 'birth_date', 'birth_year'] then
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

create function public.username_available(p_username text) returns boolean
  language plpgsql security definer
  set search_path = public
  as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Inte inloggad.';
  end if;
  if not exists (select 1 from public.profiles where id = me and onboarded_at is null) then
    return null;
  end if;
  if p_username is null or p_username !~ '^[a-z0-9._]{3,20}$' then
    return false;
  end if;
  if public.hit_rate_limit('username-check', me::text, 60) then
    return null;
  end if;
  return not exists (select 1 from public.profiles where username = p_username and id <> me);
end;
$$;
revoke execute on function public.username_available(text) from public, anon;
grant execute on function public.username_available(text) to authenticated;

create function public.lock_username() returns trigger
  language plpgsql
  set search_path = public
  as $$
begin
  if auth.uid() is not null and old.onboarded_at is not null then
    if new.username is distinct from old.username then
      raise exception 'Användarnamnet går inte att ändra.' using errcode = 'check_violation';
    end if;
    if new.onboarded_at is distinct from old.onboarded_at then
      new.onboarded_at := old.onboarded_at;
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function public.lock_username() from public, anon, authenticated;

create trigger lock_username before update on public.profiles
  for each row execute function public.lock_username();
