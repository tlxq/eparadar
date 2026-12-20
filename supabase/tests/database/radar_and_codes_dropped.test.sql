begin;

select plan(13);

select tests.create_user('d4000001-0000-0000-0000-000000000001', 'test_rc_owner', 'RcOwner');
select tests.create_user('e4000002-0000-0000-0000-000000000001', 'test_rc_friend', 'RcFriend');
select tests.create_user('f4000003-0000-0000-0000-000000000001', 'test_rc_stranger', 'RcStranger');

insert into public.friendships (requester_id, addressee_id, status) values
  ('d4000001-0000-0000-0000-000000000001', 'e4000002-0000-0000-0000-000000000001', 'accepted');

select hasnt_table('public', 'nearby_presence', 'the radar presence table is gone');
select hasnt_table('public', 'friend_codes', 'the friend code table is gone');
select hasnt_table('public', 'friend_code_attempts', 'the code-try log is gone');
select hasnt_function('public', 'scan_nearby', 'scan_nearby is gone');
select hasnt_function('public', 'redeem_friend_code', 'redeem_friend_code is gone');
select hasnt_function('public', 'current_friend_code', 'current_friend_code is gone');
select is(
  (select count(*)::int from cron.job where jobname = 'purge-friend-code-attempts'),
  0,
  'the code-try purge job is gone'
);

select lives_ok(
  $$ select public.purge_expired_map_data() $$,
  'the map purge still runs'
);

select tests.login_anon();

select throws_ok(
  $$ select public.find_polare('test_rc_owner') $$,
  '42501',
  null,
  'logged out cannot look up a username'
);

select tests.login_as('f4000003-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.profiles where id = 'd4000001-0000-0000-0000-000000000001'),
  0,
  'a stranger cannot read the profile'
);

select tests.login_as('e4000002-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.profiles where id = 'd4000001-0000-0000-0000-000000000001'),
  1,
  'a friend still reads the profile'
);

select tests.login_as('d4000001-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.friendships where requester_id = 'd4000001-0000-0000-0000-000000000001'),
  1,
  'the owner still sees the friendship'
);

select lives_ok(
  $$ select * from public.friendships $$,
  'the owner reads friendships with the code tables gone'
);

select * from finish();
rollback;
