begin;

select plan(22);

select tests.create_user('aaaaaaaa-0000-0000-0000-00000000a001', 'test-wl-owner', 'Owner');
select tests.create_user('bbbbbbbb-0000-0000-0000-00000000b001', 'test-wl-stranger', 'Stranger');

select tests.login_anon();

select throws_ok(
  $$select public.join_waitlist('anon@example.com', '203.0.113.1')$$,
  '42501', null, 'a logged-out caller cannot call join_waitlist'
);
select throws_ok(
  $$select count(*) from public.waitlist$$,
  '42501', null, 'a logged-out caller cannot read the waitlist'
);
select throws_ok(
  $$insert into public.waitlist (email) values ('anon@example.com')$$,
  '42501', null, 'a logged-out caller cannot write to the waitlist'
);

select throws_ok(
  $$select public.hit_rate_limit('age-check', '203.0.113.1', 5)$$,
  '42501', null, 'a logged-out caller cannot call hit_rate_limit'
);

select tests.login_as('bbbbbbbb-0000-0000-0000-00000000b001');

select throws_ok(
  $$select public.hit_rate_limit('age-check', '203.0.113.1', 5)$$,
  '42501', null, 'a signed-in user cannot call hit_rate_limit'
);
select throws_ok(
  $$select public.join_waitlist('stranger@example.com', '203.0.113.1')$$,
  '42501', null, 'a signed-in user cannot call join_waitlist'
);
select throws_ok(
  $$select count(*) from public.rate_limit_attempts$$,
  '42501', null, 'a signed-in user cannot read the attempts'
);
select throws_ok(
  $$select count(*) from public.waitlist$$,
  '42501', null, 'a signed-in user cannot read the waitlist'
);

select tests.login_as('aaaaaaaa-0000-0000-0000-00000000a001');

select throws_ok(
  $$select public.purge_rate_limit_attempts()$$,
  '42501', null, 'a signed-in user cannot purge the attempts'
);

select tests.logout();
select tests.login_service();

select is(public.join_waitlist('  Ny@Example.com ', '203.0.113.7'), 'ok', 'the server adds an address');
select is(public.join_waitlist('ny@example.com', '203.0.113.7'), 'duplicate', 'the same address again is reported as a duplicate');
select is(public.join_waitlist(' NY@example.com ', '203.0.113.7'), 'duplicate', 'a duplicate is found whatever the case and spacing');
select is(public.join_waitlist('inte-en-adress', '203.0.113.7'), 'invalid', 'a bad address is refused');

select tests.logout();

select is(
  (select count(*)::int from public.waitlist where email = 'ny@example.com'),
  1, 'the address is stored once, trimmed and lower case'
);
select is(
  (select count(*)::int from public.rate_limit_attempts where ip_hash like '%203.0.113%'),
  0, 'the IP address is stored only as a hash'
);

select tests.login_service();
do $$ begin perform public.join_waitlist('a' || n || '@example.com', '203.0.113.7') from generate_series(1, 2) n; end $$;
select is(
  public.join_waitlist('sjatte@example.com', '203.0.113.7'),
  'limited', 'the sixth try within ten minutes from one IP is refused'
);

select is(public.hit_rate_limit('age-check', '203.0.113.9', 2), false, 'the first call is let through');
select is(public.hit_rate_limit('age-check', '203.0.113.9', 2), false, 'a call at the limit is let through');
select is(public.hit_rate_limit('age-check', '203.0.113.9', 2), true, 'the call past the limit is refused');
select is(public.hit_rate_limit('age-check', '203.0.113.10', 2), false, 'another IP has its own count');
select is(public.hit_rate_limit('other-scope', '203.0.113.9', 2), false, 'another scope has its own count');
select is(
  (select count(*)::int from public.rate_limit_attempts where scope = 'age-check' and ip_hash like '%203.0.113%'),
  0, 'hit_rate_limit stores the IP address only as a hash'
);

select * from finish();
rollback;
