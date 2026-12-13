begin;

select plan(15);

select tests.create_user('d8000001-0000-0000-0000-000000000001', 'test_near_me', 'NearMe');
select tests.create_user('d8000002-0000-0000-0000-000000000001', 'test_near_close', 'NearClose');
select tests.create_user('d8000003-0000-0000-0000-000000000001', 'test_near_far', 'NearFar');
select tests.create_user('d8000004-0000-0000-0000-000000000001', 'test_near_blocked', 'NearBlocked');
select tests.create_user('d8000005-0000-0000-0000-000000000001', 'test_near_friend', 'NearFriend');
select tests.create_user('d8000006-0000-0000-0000-000000000001', 'test_near_stale', 'NearStale');
select tests.create_user('d8000007-0000-0000-0000-000000000001', 'test_near_sent', 'NearSent');
select tests.create_user('d8000008-0000-0000-0000-000000000001', 'test_near_received', 'NearReceived');

insert into public.friendships (requester_id, addressee_id, status, blocked_by) values
  ('d8000004-0000-0000-0000-000000000001', 'd8000001-0000-0000-0000-000000000001', 'blocked', 'd8000004-0000-0000-0000-000000000001');

insert into public.friendships (requester_id, addressee_id, status) values
  ('d8000001-0000-0000-0000-000000000001', 'd8000005-0000-0000-0000-000000000001', 'accepted'),
  ('d8000001-0000-0000-0000-000000000001', 'd8000007-0000-0000-0000-000000000001', 'pending'),
  ('d8000008-0000-0000-0000-000000000001', 'd8000001-0000-0000-0000-000000000001', 'pending');

insert into public.nearby_presence (user_id, lat, lng, seen_at) values
  ('d8000002-0000-0000-0000-000000000001', 59.38700, 16.93850, now()),
  ('d8000003-0000-0000-0000-000000000001', 59.39000, 16.93850, now()),
  ('d8000004-0000-0000-0000-000000000001', 59.38670, 16.93860, now()),
  ('d8000005-0000-0000-0000-000000000001', 59.38660, 16.93840, now()),
  ('d8000006-0000-0000-0000-000000000001', 59.38665, 16.93850, now() - interval '1 minute'),
  ('d8000007-0000-0000-0000-000000000001', 59.38668, 16.93855, now()),
  ('d8000008-0000-0000-0000-000000000001', 59.38662, 16.93845, now());

select tests.login_as('d8000001-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.nearby_presence),
  0,
  'nobody can read the presence table directly'
);

select is(
  (select request_state from public.scan_nearby(59.38665, 16.93850) where username = 'test_near_close'),
  'none',
  'someone about 40 m away with the radar open is listed'
);

select is(
  (select count(*)::int from public.scan_nearby(59.38665, 16.93850) where username = 'test_near_far'),
  0,
  'someone about 370 m away is not listed'
);

select is(
  (select count(*)::int from public.scan_nearby(59.38665, 16.93850) where username = 'test_near_blocked'),
  0,
  'a user who blocked you is never listed'
);

select is(
  (select count(*)::int from public.scan_nearby(59.38665, 16.93850) where username = 'test_near_friend'),
  0,
  'existing friends are left out'
);

select is(
  (select count(*)::int from public.scan_nearby(59.38665, 16.93850) where username = 'test_near_stale'),
  0,
  'someone who closed the radar a minute ago is no longer listed'
);

select is(
  (select request_state from public.scan_nearby(59.38665, 16.93850) where username = 'test_near_sent'),
  'sent',
  'a pending request you sent shows as sent'
);

select is(
  (select request_state from public.scan_nearby(59.38665, 16.93850) where username = 'test_near_received'),
  'received',
  'a pending request to you shows as received'
);

select tests.login_as('d8000004-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.scan_nearby(59.38670, 16.93860) where username = 'test_near_me'),
  0,
  'the blocker does not see the person they blocked either'
);

select tests.login_as('d8000002-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.scan_nearby(59.38700, 16.93850) where username = 'test_near_me'),
  1,
  'scanning makes you visible to others nearby'
);

select tests.login_as('d8000001-0000-0000-0000-000000000001');
select public.leave_nearby();

select tests.login_as('d8000002-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.scan_nearby(59.38700, 16.93850) where username = 'test_near_me'),
  0,
  'leaving the radar makes you invisible immediately'
);

select tests.login_as('d8000001-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.scan_nearby(59.39000, 16.93850) where username = 'test_near_far'),
  0,
  'a jump of 370 m in no time lists nobody at the new place, even after leaving the radar'
);

select is(
  (select count(*)::int from public.scan_nearby(59.38690, 16.93850) where username = 'test_near_close'),
  1,
  'a short move of about 30 m still scans as normal'
);

select tests.login_as('d8000007-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from generate_series(1, 150) as g(n), lateral public.scan_nearby(59.38668 + g.n * 0, 16.93855) as s where s.username = 'test_near_close'),
  150,
  'scanning every 5 seconds for 10 minutes stays under the limit'
);

select is(
  (select count(*)::int from public.scan_nearby(59.38668, 16.93855) where username = 'test_near_close'),
  0,
  'past 150 scans in 10 minutes nobody is listed'
);

select * from finish();
rollback;
