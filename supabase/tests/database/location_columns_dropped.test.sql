begin;

select plan(12);

select tests.create_user('a3000000-0000-0000-0000-000000000041', 'test_cols_alice', 'Alice');
select tests.create_user('a3000000-0000-0000-0000-000000000042', 'test_cols_bob', 'Bob');
select tests.create_user('a3000000-0000-0000-0000-000000000043', 'test_cols_carol', 'Carol');

insert into public.friendships (requester_id, addressee_id, status) values
  ('a3000000-0000-0000-0000-000000000041', 'a3000000-0000-0000-0000-000000000042', 'accepted');

insert into public.locations (user_id, lat, lng, sharing_enabled) values
  ('a3000000-0000-0000-0000-000000000041', 59.30123, 18.10456, true);

select is(
  (select count(*)::int from information_schema.columns
    where table_schema = 'public' and table_name = 'locations'
      and column_name in ('sharing_until', 'approximate_enabled')),
  0,
  'The old sharing and approximate columns are gone'
);

select is(
  (select count(*)::int from pg_proc
    where proname in ('fuzz_location_before_write', 'end_timed_sharing')),
  0,
  'The functions that served them are gone'
);

select tests.login_anon();
select throws_ok(
  $$select 1 from public.locations$$,
  '42501',
  null,
  'Logged out cannot read locations'
);
select throws_ok(
  $$update public.locations set lat = 1$$,
  '42501',
  null,
  'Logged out cannot write locations'
);

select tests.login_as('a3000000-0000-0000-0000-000000000043');
select is_empty(
  $$select 1 from public.locations where user_id = 'a3000000-0000-0000-0000-000000000041'$$,
  'A stranger cannot read a friend-only location'
);
select throws_ok(
  $$insert into public.locations (user_id, lat, lng, sharing_enabled)
    values ('a3000000-0000-0000-0000-000000000041', 1, 1, true)$$,
  '42501',
  null,
  'A stranger cannot write another user''s location'
);

select tests.login_as('a3000000-0000-0000-0000-000000000042');
select is(
  (select lat from public.locations where user_id = 'a3000000-0000-0000-0000-000000000041'),
  59.30123::double precision,
  'A friend sees the exact position'
);
select is_empty(
  $$update public.locations set lat = 1
    where user_id = 'a3000000-0000-0000-0000-000000000041' returning 1$$,
  'A friend cannot move another user''s location'
);

select tests.login_as('a3000000-0000-0000-0000-000000000041');
select lives_ok(
  $$update public.locations set lat = 59.30999, lng = 18.10999
    where user_id = 'a3000000-0000-0000-0000-000000000041'$$,
  'The owner can write their location'
);
select is(
  (select lat from public.locations where user_id = 'a3000000-0000-0000-0000-000000000041'),
  59.30999::double precision,
  'The owner''s position is stored exactly'
);
select lives_ok(
  $$update public.locations set hidden_until = now() + interval '1 hour'
    where user_id = 'a3000000-0000-0000-0000-000000000041'$$,
  'The owner can hide'
);
select is(
  (select lat from public.locations where user_id = 'a3000000-0000-0000-0000-000000000041'),
  null::double precision,
  'Hiding still clears the position'
);

select * from finish();

rollback;
