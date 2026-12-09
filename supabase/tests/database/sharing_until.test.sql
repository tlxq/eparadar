begin;

select plan(14);

select tests.create_user('5a000001-0000-0000-0000-000000000001', 'test-until-alice', 'Alice');
select tests.create_user('5b000002-0000-0000-0000-000000000002', 'test-until-bob', 'Bob');
select tests.create_user('5c000003-0000-0000-0000-000000000003', 'test-until-carol', 'Carol');
select tests.create_user('5d000004-0000-0000-0000-000000000004', 'test-until-dan', 'Dan');
select tests.create_user('5e000005-0000-0000-0000-000000000005', 'test-until-eve', 'Eve');

insert into public.friendships (requester_id, addressee_id, status) values
  ('5a000001-0000-0000-0000-000000000001', '5b000002-0000-0000-0000-000000000002', 'accepted'),
  ('5d000004-0000-0000-0000-000000000004', '5b000002-0000-0000-0000-000000000002', 'accepted'),
  ('5e000005-0000-0000-0000-000000000005', '5b000002-0000-0000-0000-000000000002', 'accepted');

insert into public.locations (user_id, lat, lng, sharing_enabled, sharing_until) values
  ('5a000001-0000-0000-0000-000000000001', 59.3, 18.1, true, now() + interval '20 hours'),
  ('5d000004-0000-0000-0000-000000000004', 59.3, 18.1, true, now() - interval '1 minute'),
  ('5e000005-0000-0000-0000-000000000005', 59.3, 18.1, true, null);

select is(
  (select sharing_until from public.locations where user_id = '5a000001-0000-0000-0000-000000000001'),
  now() + interval '8 hours',
  'a share longer than 8 hours is cut to 8 hours'
);

select ok(
  (select not sharing_enabled and sharing_until is null from public.locations
    where user_id = '5d000004-0000-0000-0000-000000000004'),
  'a share whose time has passed is turned off when written'
);

update public.locations set sharing_enabled = false
  where user_id = '5a000001-0000-0000-0000-000000000001';

select is(
  (select sharing_until from public.locations where user_id = '5a000001-0000-0000-0000-000000000001'),
  null,
  'turning sharing off clears its end time'
);

update public.locations set sharing_enabled = true, sharing_until = now() + interval '1 hour'
  where user_id = '5a000001-0000-0000-0000-000000000001';

alter table public.locations disable trigger locations_end_timed_sharing;
update public.locations set sharing_enabled = true, sharing_until = now() - interval '1 minute'
  where user_id = '5d000004-0000-0000-0000-000000000004';
alter table public.locations enable trigger locations_end_timed_sharing;

select tests.login_anon();

select throws_ok(
  $$select count(*) from public.locations$$,
  '42501',
  null,
  'a logged-out caller reads no positions'
);

select tests.login_as('5c000003-0000-0000-0000-000000000003');

select is(
  (select count(*)::int from public.locations),
  0,
  'a stranger sees no positions'
);

select tests.login_as('5b000002-0000-0000-0000-000000000002');

select is(
  (select count(*)::int from public.locations where user_id = '5a000001-0000-0000-0000-000000000001'),
  1,
  'a friend sees a share before its end time'
);

select is(
  (select count(*)::int from public.locations where user_id = '5d000004-0000-0000-0000-000000000004'),
  0,
  'a friend no longer sees a share after its end time'
);

select is(
  (select count(*)::int from public.locations where user_id = '5e000005-0000-0000-0000-000000000005'),
  1,
  'a friend sees a share with no end time'
);

select is(
  (select people from public.evening_heat()),
  2,
  'the evening heat leaves out a friend whose share has ended'
);

select tests.login_as('5d000004-0000-0000-0000-000000000004');

select is(
  (select count(*)::int from public.locations where user_id = '5d000004-0000-0000-0000-000000000004'),
  1,
  'the owner still sees their own row after the end time'
);

select tests.logout();

select public.purge_expired_map_data();

select ok(
  (select not sharing_enabled and sharing_until is null from public.locations
    where user_id = '5d000004-0000-0000-0000-000000000004'),
  'the cleanup turns off a share whose time has passed'
);

select is(
  (select count(*)::int from public.heat_points where user_id = '5d000004-0000-0000-0000-000000000004'),
  0,
  'the cleanup deletes the heat of a share that has ended'
);

select ok(
  (select sharing_enabled from public.locations where user_id = '5a000001-0000-0000-0000-000000000001'),
  'the cleanup leaves a share that has time left'
);

select is(
  (select count(*)::int from public.heat_points where user_id = '5a000001-0000-0000-0000-000000000001'),
  1,
  'the cleanup keeps the heat of a share that has time left'
);

select * from finish();

rollback;
