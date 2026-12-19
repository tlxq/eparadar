begin;

select plan(4);

select tests.create_user('aaaaaaaa-0000-0000-0000-0000000000a1', 'test_limit_alice', 'Alice');
select tests.create_user('bbbbbbbb-0000-0000-0000-0000000000b2', 'test_limit_bob', 'Bob');
select tests.create_user('cccccccc-0000-0000-0000-0000000000c3', 'test_limit_carol', 'Carol');

insert into public.friendships (requester_id, addressee_id, status) values
  ('aaaaaaaa-0000-0000-0000-0000000000a1', 'bbbbbbbb-0000-0000-0000-0000000000b2', 'accepted');

insert into public.reports (reporter_id, reported_user_id, target_type, target_id, reason)
select 'cccccccc-0000-0000-0000-0000000000c3', 'aaaaaaaa-0000-0000-0000-0000000000a1', 'post', gen_random_uuid(), 'spam'
from generate_series(1, 20);

select tests.login_anon();
select throws_ok(
  $$select public.report_content('profile', 'aaaaaaaa-0000-0000-0000-0000000000a1', 'spam')$$,
  '42501',
  null,
  'a logged-out caller cannot report'
);

select tests.login_as('cccccccc-0000-0000-0000-0000000000c3');
select count(*) from public.find_polare('test_limit_alice');
select throws_ok(
  $$select public.report_content('profile', 'aaaaaaaa-0000-0000-0000-0000000000a1', 'spam')$$,
  'P0001',
  'Du har rapporterat mycket på kort tid. Vänta en stund och testa igen.',
  'a stranger over the hourly limit is told to wait and try again'
);

select tests.login_as('bbbbbbbb-0000-0000-0000-0000000000b2');
select count(*) from public.find_polare('test_limit_alice');
select lives_ok(
  $$select public.report_content('profile', 'aaaaaaaa-0000-0000-0000-0000000000a1', 'spam')$$,
  'a friend under the limit can report'
);

select tests.login_as('aaaaaaaa-0000-0000-0000-0000000000a1');
select throws_ok(
  $$select public.report_content('profile', 'aaaaaaaa-0000-0000-0000-0000000000a1', 'spam')$$,
  'P0001',
  'Du kan inte rapportera dig själv.',
  'the owner cannot report themselves'
);

select tests.logout();

select * from finish();

rollback;
