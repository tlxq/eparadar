begin;

select plan(14);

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

select tests.login_as('bbbbbbbb-0000-0000-0000-00000000b001');

select throws_ok(
  $$select public.join_waitlist('stranger@example.com', '203.0.113.1')$$,
  '42501', null, 'a signed-in user cannot call join_waitlist'
);
select throws_ok(
  $$select count(*) from public.waitlist_attempts$$,
  '42501', null, 'a signed-in user cannot read the attempts'
);
select throws_ok(
  $$select count(*) from public.waitlist$$,
  '42501', null, 'a signed-in user cannot read the waitlist'
);

select tests.login_as('aaaaaaaa-0000-0000-0000-00000000a001');

select throws_ok(
  $$select public.purge_waitlist_attempts()$$,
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
  (select count(*)::int from public.waitlist_attempts where ip_hash like '%203.0.113%'),
  0, 'the IP address is stored only as a hash'
);

select tests.login_service();
do $$ begin perform public.join_waitlist('a' || n || '@example.com', '203.0.113.7') from generate_series(1, 2) n; end $$;
select is(
  public.join_waitlist('sjatte@example.com', '203.0.113.7'),
  'limited', 'the sixth try within ten minutes from one IP is refused'
);

select * from finish();
rollback;
