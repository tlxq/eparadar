begin;

select plan(17);

select is(
  public.fade_at('2026-12-19 23:00 Europe/Stockholm'),
  '2026-12-20 05:00 Europe/Stockholm'::timestamptz,
  'something from the evening fades at 05:00 the next morning'
);

select is(
  public.fade_at('2026-12-20 03:00 Europe/Stockholm'),
  '2026-12-20 05:00 Europe/Stockholm'::timestamptz,
  'something from the night fades at 05:00 the same morning'
);

select is(
  public.fade_at('2026-12-20 05:00 Europe/Stockholm'),
  '2026-12-21 05:00 Europe/Stockholm'::timestamptz,
  'something from 05:00 lasts the whole day'
);

select is(
  public.fade_at('2027-03-28 01:00 Europe/Stockholm'),
  '2027-03-28 03:00 UTC'::timestamptz,
  'the night the clocks go forward still ends at 05:00 Swedish time'
);

select tests.create_user('fa000001-0000-0000-0000-000000000001', 'test_fade_alice', 'Alice');
select tests.create_user('fa000002-0000-0000-0000-000000000002', 'test_fade_bob', 'Bob');
select tests.create_user('fa000003-0000-0000-0000-000000000003', 'test_fade_carol', 'Carol');
select tests.create_user('fa000004-0000-0000-0000-000000000004', 'test_fade_dan', 'Dan');

insert into public.friendships (requester_id, addressee_id, status) values
  ('fa000001-0000-0000-0000-000000000001', 'fa000002-0000-0000-0000-000000000002', 'accepted'),
  ('fa000004-0000-0000-0000-000000000004', 'fa000002-0000-0000-0000-000000000002', 'accepted');

insert into public.locations (user_id, lat, lng, sharing_enabled, status_text) values
  ('fa000001-0000-0000-0000-000000000001', 59.3, 18.1, true, 'Ute och kör'),
  ('fa000004-0000-0000-0000-000000000004', 59.3, 18.1, true, null);

select is(
  (select status_expires_at from public.locations
    where user_id = 'fa000001-0000-0000-0000-000000000001'),
  public.fade_at(now()),
  'a status lasts until 05:00'
);

insert into public.spots (id, creator_id, kind, name, lat, lng) values
  ('fa0000a1-0000-0000-0000-000000000001', 'fa000001-0000-0000-0000-000000000001', 'ragg', 'Torget', 59.3, 18.1);
insert into public.spots (id, creator_id, kind, warning_type, lat, lng) values
  ('fa0000a2-0000-0000-0000-000000000002', 'fa000001-0000-0000-0000-000000000001', 'varning', 'halka', 59.3, 18.1);

select is(
  (select expires_at from public.spots where id = 'fa0000a1-0000-0000-0000-000000000001'),
  public.fade_at(now()),
  'a ställe lasts until 05:00'
);

select is(
  (select expires_at - created_at from public.spots where id = 'fa0000a2-0000-0000-0000-000000000002'),
  interval '2 hours',
  'a warning keeps its 2 hours'
);

update public.locations set updated_at = public.fade_at(now()) - interval '1 day 1 minute'
  where user_id = 'fa000004-0000-0000-0000-000000000004';

insert into public.heat_points (user_id, cell_lat, cell_lng, seen_at) values
  ('fa000001-0000-0000-0000-000000000001', 59.4, 18.2, public.fade_at(now()) - interval '1 day 1 minute'),
  ('fa000004-0000-0000-0000-000000000004', 59.4, 18.2, public.fade_at(now()) - interval '1 day 1 minute');

select tests.login_anon();

select throws_ok(
  $$select count(*) from public.locations$$,
  '42501',
  null,
  'a logged-out caller reads no positions'
);

select tests.login_as('fa000003-0000-0000-0000-000000000003');

select is(
  (select count(*)::int from public.locations
    where user_id in ('fa000001-0000-0000-0000-000000000001', 'fa000004-0000-0000-0000-000000000004')),
  0,
  'a stranger sees no positions'
);

select is(
  (select count(*)::int from public.spots where creator_id = 'fa000001-0000-0000-0000-000000000001'),
  0,
  'a stranger sees no ställen'
);

select tests.login_as('fa000002-0000-0000-0000-000000000002');

select is(
  (select count(*)::int from public.locations where user_id = 'fa000001-0000-0000-0000-000000000001'),
  1,
  'a friend sees a spot from today'
);

select is(
  (select count(*)::int from public.locations where user_id = 'fa000004-0000-0000-0000-000000000004'),
  0,
  'a friend does not see a spot from before 05:00'
);

select is(
  (select count(*)::int from public.evening_heat() where lat = 59.4),
  0,
  'heat from before 05:00 is gone'
);

select tests.login_as('fa000004-0000-0000-0000-000000000004');

select is(
  (select count(*)::int from public.locations where user_id = 'fa000004-0000-0000-0000-000000000004'),
  1,
  'the owner still sees their own row'
);

select tests.logout();

select public.purge_expired_map_data();

select ok(
  (select lat is null from public.locations where user_id = 'fa000004-0000-0000-0000-000000000004'),
  'the cleanup clears a spot from before 05:00'
);

select ok(
  (select lat is not null from public.locations where user_id = 'fa000001-0000-0000-0000-000000000001'),
  'the cleanup keeps a spot from today'
);

select is(
  (select count(*)::int from public.heat_points where cell_lat = 59.4),
  0,
  'the cleanup deletes heat from before 05:00'
);

select * from finish();

rollback;
