begin;

select plan(13);

select tests.create_user('a1000001-0000-0000-0000-000000000001', 'test_fcg_owner', 'FcgOwner');
select tests.create_user('b2000002-0000-0000-0000-000000000002', 'test_fcg_stranger', 'FcgStranger');
select tests.create_user('c3000003-0000-0000-0000-000000000003', 'test_fcg_friend', 'FcgFriend');
select tests.create_user('d4000004-0000-0000-0000-000000000004', 'test_fcg_newbie', 'FcgNewbie');
select tests.create_user('e5000005-0000-0000-0000-000000000005', 'test_fcg_pool', 'FcgPool');

update public.profiles set created_at = now() - interval '30 days'
where id in (
  'a1000001-0000-0000-0000-000000000001',
  'b2000002-0000-0000-0000-000000000002',
  'c3000003-0000-0000-0000-000000000003'
);

insert into public.friendships (requester_id, addressee_id, status) values
  ('c3000003-0000-0000-0000-000000000003', 'a1000001-0000-0000-0000-000000000001', 'accepted');

insert into public.friend_codes (user_id, code, expires_at) values
  ('a1000001-0000-0000-0000-000000000001', 'ZZZZZZ', now() + interval '1 day');

select tests.login_anon();
select throws_ok(
  $$select * from public.redeem_friend_code('ZZZZZZ')$$,
  '42501', null, 'logged out cannot redeem a friend code'
);
select throws_ok(
  $$select count(*) from public.friend_code_attempts$$,
  '42501', null, 'logged out cannot read attempt rows'
);

select tests.login_as('b2000002-0000-0000-0000-000000000002');
select is(
  (select outcome from public.redeem_friend_code('ZZZZZZ')),
  'sent',
  'an established stranger redeems a valid code'
);
select is(
  (select count(*)::int from public.friend_code_attempts),
  0,
  'a stranger cannot read attempt rows, not even their own'
);

select tests.login_as('c3000003-0000-0000-0000-000000000003');
select is(
  (select outcome from public.redeem_friend_code('ZZZZZZ')),
  'already_friends',
  'a friend redeems the code and learns they are already friends'
);

select tests.login_as('a1000001-0000-0000-0000-000000000001');
select is(
  (select outcome from public.redeem_friend_code('ZZZZZZ')),
  'own_code',
  'the owner redeeming their own code is told so'
);
select is(
  (select count(*)::int from public.friend_code_attempts),
  0,
  'the owner cannot read the attempt rows of people who tried their code'
);

reset role;
insert into public.friend_code_attempts (user_id, attempted_at)
select 'b2000002-0000-0000-0000-000000000002', now() - interval '2 hours' + (g || ' minutes')::interval
from generate_series(1, 28) g;
select tests.login_as('b2000002-0000-0000-0000-000000000002');
select lives_ok(
  $$select * from public.redeem_friend_code('ZZZZZZ')$$,
  'an account under its daily cap of 30 still gets through'
);
select throws_ok(
  $$select * from public.redeem_friend_code('ZZZZZZ')$$,
  'P0001', 'För många försök. Vänta några minuter och prova igen.',
  'an account at 30 attempts in a day is refused even when its last 10 minutes are quiet'
);

reset role;
select is(
  (select count(*)::int from public.friend_code_attempts where user_id = 'b2000002-0000-0000-0000-000000000002'),
  30,
  'a refused attempt is not counted again'
);

insert into public.friend_code_attempts (user_id, attempted_at)
select 'e5000005-0000-0000-0000-000000000005', now() - (g || ' seconds')::interval
from generate_series(1, 60) g;

select tests.login_as('d4000004-0000-0000-0000-000000000004');
select throws_ok(
  $$select * from public.redeem_friend_code('AAAAAA')$$,
  'P0001', 'För många försök. Vänta några minuter och prova igen.',
  'a new account is refused once new accounts together have made 60 attempts in an hour'
);

select tests.login_as('c3000003-0000-0000-0000-000000000003');
select lives_ok(
  $$select * from public.redeem_friend_code('AAAAAA')$$,
  'an established account is not held back by the new-account pool'
);

reset role;
update public.friend_code_attempts set attempted_at = now() - interval '25 hours'
where user_id = 'e5000005-0000-0000-0000-000000000005';
select public.purge_friend_code_attempts();
select is(
  (select count(*)::int from public.friend_code_attempts where user_id = 'e5000005-0000-0000-0000-000000000005'),
  0,
  'attempt rows older than a day are purged'
);

select * from finish();
rollback;
