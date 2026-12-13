begin;

select plan(9);

select tests.create_user('a2000000-0000-0000-0000-000000000031', 'test_exact_alice', 'Alice');
select tests.create_user('a2000000-0000-0000-0000-000000000032', 'test_exact_bob', 'Bob');
select tests.create_user('a2000000-0000-0000-0000-000000000033', 'test_exact_carol', 'Carol');

insert into public.friendships (requester_id, addressee_id, status) values
  ('a2000000-0000-0000-0000-000000000031', 'a2000000-0000-0000-0000-000000000032', 'accepted'),
  ('a2000000-0000-0000-0000-000000000033', 'a2000000-0000-0000-0000-000000000032', 'accepted');

insert into public.locations (user_id, lat, lng, sharing_enabled, approximate_enabled) values
  ('a2000000-0000-0000-0000-000000000031', 59.3, 18.1, true, true),
  ('a2000000-0000-0000-0000-000000000033', 59.31, 18.11, true, false);

update public.locations
set approximate_enabled = false,
    sharing_enabled = false
where approximate_enabled;

select results_eq(
  $$select sharing_enabled, approximate_enabled from public.locations
    where user_id = 'a2000000-0000-0000-0000-000000000031'$$,
  $$values (false, false)$$,
  'A user who shared approximately is switched off and exact'
);

select results_eq(
  $$select sharing_enabled, approximate_enabled from public.locations
    where user_id = 'a2000000-0000-0000-0000-000000000033'$$,
  $$values (true, false)$$,
  'A user who already shared exactly is left sharing'
);

select tests.login_anon();
select throws_ok(
  $$select 1 from public.locations$$,
  '42501',
  null,
  'Logged out cannot read locations'
);

select tests.login_as('a2000000-0000-0000-0000-000000000033');
select is_empty(
  $$select 1 from public.locations where user_id = 'a2000000-0000-0000-0000-000000000031'$$,
  'A stranger sees nothing of the switched-off user'
);

select tests.login_as('a2000000-0000-0000-0000-000000000032');
select is_empty(
  $$select 1 from public.locations
    where user_id = 'a2000000-0000-0000-0000-000000000031' and sharing_enabled$$,
  'A friend no longer sees the switched-off user as sharing'
);

select results_eq(
  $$select sharing_enabled, approximate_enabled, lat from public.locations
    where user_id = 'a2000000-0000-0000-0000-000000000033'$$,
  $$values (true, false, 59.31::double precision)$$,
  'A friend still sees an exact sharer at the exact spot'
);

select tests.login_as('a2000000-0000-0000-0000-000000000031');
select results_eq(
  $$select sharing_enabled, approximate_enabled from public.locations
    where user_id = 'a2000000-0000-0000-0000-000000000031'$$,
  $$values (false, false)$$,
  'The owner sees their own row switched off'
);

select lives_ok(
  $$update public.locations set sharing_enabled = true, lat = 59.3012
    where user_id = 'a2000000-0000-0000-0000-000000000031'$$,
  'The owner can opt in again'
);
select is(
  (select lat from public.locations where user_id = 'a2000000-0000-0000-0000-000000000031'),
  59.3012::double precision,
  'The new sharing is exact'
);

select * from finish();

rollback;
