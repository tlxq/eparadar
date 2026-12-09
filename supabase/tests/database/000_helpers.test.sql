create schema if not exists tests;
grant usage on schema tests to public;

drop function if exists tests.create_user(uuid, text, text);

create or replace function tests.create_user(
  p_id uuid, p_username text, p_display_name text, p_age int default 25
)
returns void
language plpgsql
as $$
begin
  insert into auth.users (id) values (p_id);
  if p_age is null then
    delete from public.user_ages where user_id = p_id;
  else
    insert into public.user_ages (user_id, birth_year)
    values (p_id, extract(year from current_date)::smallint - p_age)
    on conflict (user_id) do update set birth_year = excluded.birth_year;
  end if;
  insert into public.profiles (id, username, display_name) values (p_id, p_username, p_display_name)
  on conflict (id) do update set username = excluded.username, display_name = excluded.display_name;
end;
$$;

create or replace function tests.login_as(p_id uuid)
returns void
language plpgsql
as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', p_id::text, true);
end;
$$;

create or replace function tests.login_anon()
returns void
language plpgsql
as $$
begin
  perform set_config('role', 'anon', true);
end;
$$;

create or replace function tests.login_service()
returns void
language plpgsql
as $$
begin
  perform set_config('role', 'service_role', true);
end;
$$;

create or replace function tests.logout()
returns void
language plpgsql
as $$
begin
  perform set_config('role', 'postgres', true);
end;
$$;

grant execute on function tests.create_user(uuid, text, text, int) to public;
grant execute on function tests.login_as(uuid) to public;
grant execute on function tests.login_anon() to public;
grant execute on function tests.login_service() to public;
grant execute on function tests.logout() to public;

select plan(1);
select has_function('tests', 'login_as', array['uuid'], 'test helpers are installed');
select * from finish();
