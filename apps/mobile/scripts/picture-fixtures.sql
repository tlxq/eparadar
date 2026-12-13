do $$
declare
  anchor timestamptz := nullif(current_setting('app.seed_anchor', true), '')::timestamptz;
begin
  execute format(
    'alter table public.messages alter column created_at set default %L::timestamptz',
    anchor + interval '1 minute'
  );
end;
$$;

create sequence public.picture_friend_code_seq;

create or replace function public.generate_friend_code() returns text
  language sql
  set search_path to 'public'
as $$
  select 'FRND'
    || substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', (n % 31)::int + 1, 1)
    || substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', ((n / 31) % 31)::int + 1, 1)
  from (select nextval('public.picture_friend_code_seq') as n) s;
$$;
