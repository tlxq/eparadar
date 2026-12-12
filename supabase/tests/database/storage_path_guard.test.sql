begin;

select plan(7);

create function pg_temp.unguarded()
returns table (found text)
language sql
as $$
  select c.table_name || '.' || c.column_name
  from information_schema.columns c
  join information_schema.tables t
    on t.table_schema = c.table_schema and t.table_name = c.table_name
  where c.table_schema = 'public'
    and t.table_type = 'BASE TABLE'
    and (c.column_name ~ '(_path|_url)$' or c.column_name = 'path')
    and not exists (
      select 1 from pg_constraint k
      where k.conrelid = format('public.%I', c.table_name)::regclass
        and k.contype = 'c'
        and pg_get_constraintdef(k.oid) ~ ('split_part\(.*\m' || c.column_name || '\M')
    )
    and not exists (
      select 1 from pg_trigger g
      where g.tgrelid = format('public.%I', c.table_name)::regclass
        and not g.tgisinternal
        and g.tgname = c.table_name || '_' || c.column_name || '_folder'
    )
    and (c.table_name || '.' || c.column_name) not in (
      'problem_reports.screenshot_path',
      'storage_cleanup.path'
    )
  order by 1
$$;

select is(
  (select string_agg(found, ', ') from pg_temp.unguarded()),
  null,
  'every storage path column is checked against its owner folder; allowed without a check: '
    || 'problem_reports.screenshot_path (RLS with no policy, only written by the report function, which requires the caller to own the object), '
    || 'storage_cleanup.path (server-side delete queue, RLS with no policy, written only by triggers)'
);

select is(
  (select count(*)::int from information_schema.columns
   where table_schema = 'public'
     and (table_name, column_name) in (('problem_reports', 'screenshot_path'), ('storage_cleanup', 'path'))),
  2,
  'both allow-listed columns still exist, so the allow list is not stale'
);

create table public.guard_probe (id int primary key, file_path text);

select is(
  (select string_agg(found, ', ') from pg_temp.unguarded()),
  'guard_probe.file_path',
  'a new path column without a folder check is reported'
);

alter table public.guard_probe
  add constraint guard_probe_file_path_folder check (split_part(file_path, '/', 1) = id::text);

select is(
  (select string_agg(found, ', ') from pg_temp.unguarded()),
  null,
  'the same column passes once it has a folder check'
);

select tests.create_user('a7000000-0000-0000-0000-000000000071', 'test_guard_alice', 'Alice');
select tests.create_user('b7000000-0000-0000-0000-000000000072', 'test_guard_bob', 'Bob');

select throws_ok(
  $$insert into public.cars (owner_id, make, model, photo_url)
    values ('a7000000-0000-0000-0000-000000000071', 'Volvo', 'Amazon', 'b7000000-0000-0000-0000-000000000072/car.jpg')$$,
  '23514',
  null,
  'a car cannot point at a file in another user folder'
);

select throws_ok(
  $$insert into public.cars (owner_id, make, model, photo_url)
    values ('a7000000-0000-0000-0000-000000000071', 'Volvo', 'Amazon',
      'https://x.supabase.co/storage/v1/object/public/car-photos/b7000000-0000-0000-0000-000000000072/car.jpg?t=1')$$,
  '23514',
  null,
  'a legacy public url into another user folder is refused too'
);

select lives_ok(
  $$insert into public.cars (owner_id, make, model, photo_url)
    values ('a7000000-0000-0000-0000-000000000071', 'Volvo', 'Amazon', 'a7000000-0000-0000-0000-000000000071/car.jpg')$$,
  'a car can point at a file in its own folder'
);

select * from finish();
rollback;
