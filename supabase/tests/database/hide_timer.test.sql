begin;

select plan(15);

select tests.create_user('5a000001-0000-0000-0000-000000000001', 'test_hide_alice', 'Alice');
select tests.create_user('5b000002-0000-0000-0000-000000000002', 'test_hide_bob', 'Bob');
select tests.create_user('5c000003-0000-0000-0000-000000000003', 'test_hide_carol', 'Carol');
select tests.create_user('5d000004-0000-0000-0000-000000000004', 'test_hide_dan', 'Dan');
select tests.create_user('5e000005-0000-0000-0000-000000000005', 'test_hide_eve', 'Eve');

insert into public.friendships (requester_id, addressee_id, status) values
  ('5a000001-0000-0000-0000-000000000001', '5b000002-0000-0000-0000-000000000002', 'accepted'),
  ('5d000004-0000-0000-0000-000000000004', '5b000002-0000-0000-0000-000000000002', 'accepted'),
  ('5e000005-0000-0000-0000-000000000005', '5b000002-0000-0000-0000-000000000002', 'accepted');

insert into public.locations (user_id, lat, lng, sharing_enabled, hidden_until) values
  ('5a000001-0000-0000-0000-000000000001', 59.3, 18.1, true, now() + interval '3 hours'),
  ('5d000004-0000-0000-0000-000000000004', 59.3, 18.1, true, now() - interval '1 minute'),
  ('5e000005-0000-0000-0000-000000000005', 59.3, 18.1, true, null);

select ok(
  (select lat is null and lng is null from public.locations
    where user_id = '5a000001-0000-0000-0000-000000000001'),
  'a hidden position is not stored'
);

select ok(
  (select hidden_until is null and lat is not null from public.locations
    where user_id = '5d000004-0000-0000-0000-000000000004'),
  'a hide whose time has passed is cleared when written'
);

update public.locations set lat = 59.4, lng = 18.2
  where user_id = '5a000001-0000-0000-0000-000000000001';

select ok(
  (select lat is null from public.locations where user_id = '5a000001-0000-0000-0000-000000000001'),
  'a position sent while hidden is dropped'
);

select is(
  (select count(*)::int from public.heat_points where user_id = '5a000001-0000-0000-0000-000000000001'),
  0,
  'a hidden user leaves no heat'
);

update public.locations set sharing_enabled = false
  where user_id = '5e000005-0000-0000-0000-000000000005';
update public.locations set hidden_until = now() + interval '1 hour'
  where user_id = '5e000005-0000-0000-0000-000000000005';

select is(
  (select hidden_until from public.locations where user_id = '5e000005-0000-0000-0000-000000000005'),
  null,
  'a hide needs sharing on'
);

update public.locations set sharing_enabled = true, lat = 59.3, lng = 18.1
  where user_id = '5e000005-0000-0000-0000-000000000005';

alter table public.locations disable trigger locations_apply_hiding;
update public.locations set lat = 59.3, lng = 18.1, hidden_until = now() - interval '1 minute'
  where user_id = '5a000001-0000-0000-0000-000000000001';
update public.locations set hidden_until = now() + interval '1 hour'
  where user_id = '5d000004-0000-0000-0000-000000000004';
alter table public.locations enable trigger locations_apply_hiding;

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
  (select count(*)::int from public.locations where user_id = '5d000004-0000-0000-0000-000000000004'),
  0,
  'a friend does not see someone who is hidden'
);

select is(
  (select count(*)::int from public.locations where user_id = '5a000001-0000-0000-0000-000000000001'),
  1,
  'a friend sees someone again once the hide has ended'
);

select is(
  (select people from public.evening_heat()),
  2,
  'the evening heat leaves out a friend who is hidden'
);

select tests.login_as('5d000004-0000-0000-0000-000000000004');

select is(
  (select count(*)::int from public.locations where user_id = '5d000004-0000-0000-0000-000000000004'),
  1,
  'the owner still sees their own row while hidden'
);

select tests.logout();

update public.locations set updated_at = now() - interval '9 hours'
  where user_id = '5e000005-0000-0000-0000-000000000005';

select tests.login_as('5b000002-0000-0000-0000-000000000002');

select is(
  (select count(*)::int from public.locations where user_id = '5e000005-0000-0000-0000-000000000005'),
  0,
  'a friend no longer sees a spot older than 8 hours'
);

select tests.logout();

select public.purge_expired_map_data();

select ok(
  (select hidden_until is null and sharing_enabled from public.locations
    where user_id = '5a000001-0000-0000-0000-000000000001'),
  'the cleanup clears a hide whose time has passed and keeps sharing on'
);

select ok(
  (select lat is null from public.locations where user_id = '5e000005-0000-0000-0000-000000000005'),
  'the cleanup clears a spot older than 8 hours'
);

update public.locations
set sharing_until = now() + interval '1 hour'
where user_id = '5e000005-0000-0000-0000-000000000005';

select ok(
  (select sharing_until is null from public.locations
    where user_id = '5e000005-0000-0000-0000-000000000005'),
  'an old app that still writes sharing_until can save, and the value is dropped'
);

select * from finish();

rollback;
