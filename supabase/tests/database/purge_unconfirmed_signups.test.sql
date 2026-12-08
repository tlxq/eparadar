begin;

select plan(10);

select tests.create_user('c1000001-0000-0000-0000-000000000001', 'test-purge-old', 'PurgeOld');
select tests.create_user('c1000002-0000-0000-0000-000000000001', 'test-purge-new', 'PurgeNew');
select tests.create_user('c1000003-0000-0000-0000-000000000001', 'test-purge-ok', 'PurgeOk');

update auth.users set created_at = now() - interval '8 days' where id = 'c1000001-0000-0000-0000-000000000001';
update auth.users set created_at = now() - interval '6 days' where id = 'c1000002-0000-0000-0000-000000000001';
update auth.users set created_at = now() - interval '30 days', email_confirmed_at = now() - interval '29 days'
where id = 'c1000003-0000-0000-0000-000000000001';

insert into public.friendships (requester_id, addressee_id, status) values
  ('c1000001-0000-0000-0000-000000000001', 'c1000003-0000-0000-0000-000000000001', 'accepted');

select tests.login_anon();
select throws_ok(
  $$select public.purge_unconfirmed_signups()$$,
  '42501', null, 'a logged-out caller cannot run the purge'
);

select tests.login_as('c1000002-0000-0000-0000-000000000001');
select throws_ok(
  $$select public.purge_unconfirmed_signups()$$,
  '42501', null, 'a stranger cannot run the purge'
);

select tests.login_as('c1000003-0000-0000-0000-000000000001');
select throws_ok(
  $$select public.purge_unconfirmed_signups()$$,
  '42501', null, 'a friend of the old account cannot run the purge'
);

select tests.login_as('c1000001-0000-0000-0000-000000000001');
select throws_ok(
  $$select public.purge_unconfirmed_signups()$$,
  '42501', null, 'the old account itself cannot run the purge'
);

select tests.logout();
select public.purge_unconfirmed_signups();

select is(
  (select count(*)::int from auth.users where id = 'c1000001-0000-0000-0000-000000000001'),
  0, 'an unconfirmed account older than 7 days is deleted'
);
select is(
  (select count(*)::int from public.profiles where id = 'c1000001-0000-0000-0000-000000000001'),
  0, 'its profile is deleted with it'
);
select is(
  (select count(*)::int from auth.users where id = 'c1000002-0000-0000-0000-000000000001'),
  1, 'an unconfirmed account under 7 days stays'
);
select is(
  (select count(*)::int from auth.users where id = 'c1000003-0000-0000-0000-000000000001'),
  1, 'a confirmed old account stays'
);
select is(
  (select count(*)::int from public.profiles where id = 'c1000003-0000-0000-0000-000000000001'),
  1, 'the confirmed account keeps its profile'
);
select is(
  (select count(*)::int from cron.job where jobname = 'purge-unconfirmed-signups'),
  1, 'the nightly job is scheduled'
);

select * from finish();
rollback;
