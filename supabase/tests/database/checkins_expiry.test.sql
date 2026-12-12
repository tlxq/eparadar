begin;

select plan(6);

select tests.create_user('c1000001-0000-0000-0000-000000000001', 'test_ckx_alice', 'Alice');
select tests.create_user('c2000002-0000-0000-0000-000000000002', 'test_ckx_bob', 'Bob');
select tests.create_user('c3000003-0000-0000-0000-000000000003', 'test_ckx_carol', 'Carol');

insert into public.friendships (requester_id, addressee_id, status) values
  ('c1000001-0000-0000-0000-000000000001', 'c2000002-0000-0000-0000-000000000002', 'accepted');

insert into public.meetups (id, creator_id, title, starts_at, lat, lng) values
  ('c5000005-0000-0000-0000-000000000001', 'c1000001-0000-0000-0000-000000000001', 'Test meet', now(), 59.3, 18.1),
  ('c5000005-0000-0000-0000-000000000002', 'c1000001-0000-0000-0000-000000000001', 'Test meet two', now(), 59.3, 18.1);

insert into public.meetup_checkins (meetup_id, user_id, checked_in_at) values
  ('c5000005-0000-0000-0000-000000000001', 'c1000001-0000-0000-0000-000000000001', now() - interval '1 hour'),
  ('c5000005-0000-0000-0000-000000000002', 'c1000001-0000-0000-0000-000000000001', now() - interval '13 hours');

select tests.login_anon();
select throws_ok(
  $$select count(*) from public.meetup_checkins$$,
  '42501',
  null,
  'logged out cannot read check-ins'
);

select tests.login_as('c3000003-0000-0000-0000-000000000003');
select is((select count(*)::int from public.meetup_checkins), 0, 'a stranger sees no check-ins');

select tests.login_as('c2000002-0000-0000-0000-000000000002');
select is(
  (select count(*)::int from public.meetup_checkins where meetup_id = 'c5000005-0000-0000-0000-000000000001'),
  1,
  'a friend reads a fresh check-in'
);
select is(
  (select count(*)::int from public.meetup_checkins where meetup_id = 'c5000005-0000-0000-0000-000000000002'),
  0,
  'a friend cannot read a 13-hour-old check-in'
);

select tests.login_as('c1000001-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from public.meetup_checkins where meetup_id = 'c5000005-0000-0000-0000-000000000001'),
  1,
  'the owner reads a fresh check-in'
);
select is(
  (select count(*)::int from public.meetup_checkins where meetup_id = 'c5000005-0000-0000-0000-000000000002'),
  0,
  'the owner no longer reads a 13-hour-old check-in'
);

select * from finish();
rollback;
