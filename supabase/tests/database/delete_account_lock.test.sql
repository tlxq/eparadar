begin;

select plan(13);

select tests.create_user('aaaaaaaa-0000-0000-0000-00000000d001', 'test-dlock-owner', 'Owner');
select tests.create_user('bbbbbbbb-0000-0000-0000-00000000d002', 'test-dlock-stranger', 'Stranger');
select tests.create_user('cccccccc-0000-0000-0000-00000000d003', 'test-dlock-friend', 'Friend');

insert into public.friendships (requester_id, addressee_id, status) values
  ('aaaaaaaa-0000-0000-0000-00000000d001', 'cccccccc-0000-0000-0000-00000000d003', 'accepted');

select tests.login_anon();

select throws_ok(
  $$select public.delete_account_attempt('aaaaaaaa-0000-0000-0000-00000000d001')$$,
  '42501', null, 'a logged-out caller cannot register a delete attempt'
);
select throws_ok(
  $$select count(*) from public.delete_account_attempts$$,
  '42501', null, 'a logged-out caller cannot read the attempts'
);

select tests.login_as('bbbbbbbb-0000-0000-0000-00000000d002');

select throws_ok(
  $$select public.delete_account_attempt('aaaaaaaa-0000-0000-0000-00000000d001')$$,
  '42501', null, 'a stranger cannot register an attempt against another user'
);
select throws_ok(
  $$select public.clear_delete_account_attempts('aaaaaaaa-0000-0000-0000-00000000d001')$$,
  '42501', null, 'a stranger cannot clear another user''s attempts'
);

select tests.login_as('cccccccc-0000-0000-0000-00000000d003');

select throws_ok(
  $$select public.delete_account_attempt('aaaaaaaa-0000-0000-0000-00000000d001')$$,
  '42501', null, 'a friend cannot register an attempt against another user'
);
select throws_ok(
  $$select count(*) from public.delete_account_attempts$$,
  '42501', null, 'a friend cannot read the attempts'
);

select tests.login_as('aaaaaaaa-0000-0000-0000-00000000d001');

select throws_ok(
  $$select public.delete_account_attempt('aaaaaaaa-0000-0000-0000-00000000d001')$$,
  '42501', null, 'the owner cannot call the attempt gate directly'
);
select throws_ok(
  $$select public.clear_delete_account_attempts('aaaaaaaa-0000-0000-0000-00000000d001')$$,
  '42501', null, 'the owner cannot reset their own lock'
);

select tests.logout();
select tests.login_service();

select is(
  (select bool_and(public.delete_account_attempt('aaaaaaaa-0000-0000-0000-00000000d001')) from generate_series(1, 5)),
  true, 'five attempts are allowed'
);
select is(
  public.delete_account_attempt('aaaaaaaa-0000-0000-0000-00000000d001'),
  false, 'the sixth failed attempt within fifteen minutes is refused'
);
select is(
  public.delete_account_attempt('cccccccc-0000-0000-0000-00000000d003'),
  true, 'another user is not locked by the owner''s attempts'
);

select public.clear_delete_account_attempts('aaaaaaaa-0000-0000-0000-00000000d001');
select is(
  public.delete_account_attempt('aaaaaaaa-0000-0000-0000-00000000d001'),
  true, 'a successful check clears the lock'
);

update public.delete_account_attempts set attempted_at = now() - interval '16 minutes'
where user_id = 'aaaaaaaa-0000-0000-0000-00000000d001';
select public.purge_delete_account_attempts();
select is(
  (select count(*)::int from public.delete_account_attempts where user_id = 'aaaaaaaa-0000-0000-0000-00000000d001'),
  0, 'attempts older than fifteen minutes are purged'
);

select * from finish();
rollback;
