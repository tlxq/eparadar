begin;

select plan(15);

select tests.create_user('aaaaaaaa-0000-0000-0000-00000000f001', 'test_fp_owner', 'FpOwner', 30);
select tests.create_user('bbbbbbbb-0000-0000-0000-00000000f002', 'test_fp_stranger', 'FpStranger', 30);
select tests.create_user('cccccccc-0000-0000-0000-00000000f003', 'test_fp_friend', 'FpFriend', 30);
select tests.create_user('dddddddd-0000-0000-0000-00000000f004', 'test_fp_teen', 'FpTeen', 16);
select tests.create_user('eeeeeeee-0000-0000-0000-00000000f005', 'test_fp_blocked', 'FpBlocked', 30);
select tests.create_user('ffffffff-0000-0000-0000-00000000f006', 'test_fp_blocker', 'FpBlocker', 30);
select tests.create_user('11111111-0000-0000-0000-00000000f007', 'test_fp_new', 'FpNew', 30);

update public.profiles set username = 'user_11111111' where id = '11111111-0000-0000-0000-00000000f007';

insert into public.friendships (requester_id, addressee_id, status, blocked_by) values
  ('aaaaaaaa-0000-0000-0000-00000000f001', 'cccccccc-0000-0000-0000-00000000f003', 'accepted', null),
  ('aaaaaaaa-0000-0000-0000-00000000f001', 'eeeeeeee-0000-0000-0000-00000000f005', 'blocked', 'aaaaaaaa-0000-0000-0000-00000000f001'),
  ('ffffffff-0000-0000-0000-00000000f006', 'aaaaaaaa-0000-0000-0000-00000000f001', 'blocked', 'ffffffff-0000-0000-0000-00000000f006');

select tests.login_anon();
select throws_ok($$select * from public.find_polare('test_fp_stranger')$$, '42501', null, 'logged out cannot call it');

select tests.login_as('aaaaaaaa-0000-0000-0000-00000000f001');

select is((select count(*)::int from public.find_polare('test_fp_stranger')), 1, 'a stranger in the same age group is found');
select is((select display_name from public.find_polare('test_fp_stranger')), 'FpStranger', 'the row carries the display name');
select is((select count(*)::int from public.find_polare('test_fp_friend')), 1, 'a friend is found');
select is((select count(*)::int from public.find_polare('test_fp_teen')), 0, 'someone in the other age group is not found');
select is((select count(*)::int from public.find_polare('test_fp_owner')), 0, 'the caller does not find themself');
select tests.logout();
delete from public.rate_limit_attempts where scope = 'find-polare';
select tests.login_as('aaaaaaaa-0000-0000-0000-00000000f001');

select is((select count(*)::int from public.find_polare('test_fp_blocked')), 0, 'someone the caller blocked is not found');
select is((select count(*)::int from public.find_polare('test_fp_blocker')), 0, 'someone who blocked the caller is not found');
select is((select count(*)::int from public.find_polare('user_11111111')), 0, 'someone who has not picked a username yet is not found');
select is((select count(*)::int from public.find_polare('test_fp_nobody')), 0, 'an unknown name returns nothing');
select is((select count(*)::int from public.find_polare('test_fp_strang')), 0, 'a prefix does not match');
select is((select count(*)::int from public.find_polare(' @Test_FP_Stranger ')), 1, 'the name is trimmed, stripped of @ and lowercased');

select tests.logout();
delete from public.rate_limit_attempts where scope = 'find-polare';
select tests.login_as('aaaaaaaa-0000-0000-0000-00000000f001');
select is((select count(*)::int from (select public.find_polare('x') from generate_series(1, 10)) s), 0, 'ten tries in 10 minutes are allowed');
select throws_ok(
  $$select * from public.find_polare('test_fp_stranger')$$,
  'P0001', 'Du har sökt för många gånger. Vänta en stund och testa igen.', 'the 11th try in 10 minutes is refused'
);

select tests.login_as('bbbbbbbb-0000-0000-0000-00000000f002');
select is((select count(*)::int from public.find_polare('test_fp_owner')), 1, 'the cap is per caller');

select * from finish();
rollback;
