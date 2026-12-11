begin;

select plan(15);

select tests.create_user('aaaaaaaa-0000-0000-0000-00000000a001', 'test-rl-owner', 'Owner');
select tests.create_user('bbbbbbbb-0000-0000-0000-00000000b001', 'test-rl-stranger', 'Stranger');
select tests.create_user('cccccccc-0000-0000-0000-00000000c001', 'test-rl-friend', 'Friend');

insert into public.friendships (requester_id, addressee_id, status, blocked_by) values
  ('aaaaaaaa-0000-0000-0000-00000000a001', 'cccccccc-0000-0000-0000-00000000c001', 'accepted', null);

select hasnt_table('public', 'waitlist', 'the waitlist table is gone');
select hasnt_function('public', 'join_waitlist', array['text', 'text'], 'join_waitlist is gone');

select tests.login_anon();

select throws_ok(
  $$select public.hit_rate_limit('age-check', '203.0.113.1', 5)$$,
  '42501', null, 'a logged-out caller cannot call hit_rate_limit'
);
select throws_ok(
  $$select count(*) from public.rate_limit_attempts$$,
  '42501', null, 'a logged-out caller cannot read the attempts'
);

select tests.login_as('bbbbbbbb-0000-0000-0000-00000000b001');

select throws_ok(
  $$select public.hit_rate_limit('age-check', '203.0.113.1', 5)$$,
  '42501', null, 'a stranger cannot call hit_rate_limit'
);
select throws_ok(
  $$select count(*) from public.rate_limit_attempts$$,
  '42501', null, 'a stranger cannot read the attempts'
);

select tests.login_as('cccccccc-0000-0000-0000-00000000c001');

select throws_ok(
  $$select public.hit_rate_limit('age-check', '203.0.113.1', 5)$$,
  '42501', null, 'a friend cannot call hit_rate_limit'
);
select throws_ok(
  $$select count(*) from public.rate_limit_attempts$$,
  '42501', null, 'a friend cannot read the attempts'
);

select tests.login_as('aaaaaaaa-0000-0000-0000-00000000a001');

select throws_ok(
  $$select public.hit_rate_limit('age-check', '203.0.113.1', 5)$$,
  '42501', null, 'the owner cannot call hit_rate_limit'
);
select throws_ok(
  $$select public.purge_rate_limit_attempts()$$,
  '42501', null, 'the owner cannot purge the attempts'
);

select tests.logout();
select tests.login_service();

select is(public.hit_rate_limit('age-check', '203.0.113.9', 2), false, 'the first call is let through');
select is(public.hit_rate_limit('age-check', '203.0.113.9', 2), false, 'a call at the limit is let through');
select is(public.hit_rate_limit('age-check', '203.0.113.9', 2), true, 'the call past the limit is refused');
select is(public.hit_rate_limit('age-check', '203.0.113.10', 2), false, 'another IP has its own count');
select is(
  (select count(*)::int from public.rate_limit_attempts where scope = 'age-check' and ip_hash like '%203.0.113%'),
  0, 'the IP address is stored only as a hash'
);

select * from finish();
rollback;
