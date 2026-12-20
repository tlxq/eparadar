begin;

select plan(17);

select tests.create_user('aaaaaaaa-0000-0000-0000-00000000e001', 'test_sp_owner', 'SpOwner', 30);
select tests.create_user('bbbbbbbb-0000-0000-0000-00000000e002', 'test_sp_conn1', 'SpConn1', 30);
select tests.create_user('cccccccc-0000-0000-0000-00000000e003', 'test_sp_conn2', 'SpConn2', 30);
select tests.create_user('dddddddd-0000-0000-0000-00000000e004', 'test_sp_two', 'SpTwo', 30);
select tests.create_user('eeeeeeee-0000-0000-0000-00000000e005', 'test_sp_one', 'SpOne', 30);
select tests.create_user('ffffffff-0000-0000-0000-00000000e006', 'test_sp_teen', 'SpTeen', 16);
select tests.create_user('11111111-0000-0000-0000-00000000e007', 'test_sp_blocked', 'SpBlocked', 30);
select tests.create_user('22222222-0000-0000-0000-00000000e008', 'test_sp_blocker', 'SpBlocker', 30);
select tests.create_user('33333333-0000-0000-0000-00000000e009', 'test_sp_pending', 'SpPending', 30);
select tests.create_user('44444444-0000-0000-0000-00000000e00a', 'test_sp_incoming', 'SpIncoming', 30);
select tests.create_user('55555555-0000-0000-0000-00000000e00b', 'test_sp_new', 'SpNew', 30);
select tests.create_user('66666666-0000-0000-0000-00000000e00c', 'test_sp_far', 'SpFar', 30);
select tests.create_user('77777777-0000-0000-0000-00000000e00d', 'test_sp_direct', 'SpDirect', 30);
select tests.create_user('88888888-0000-0000-0000-00000000e00e', 'test_sp_stranger', 'SpStranger', 30);

update public.profiles set username = 'user_55555555' where id = '55555555-0000-0000-0000-00000000e00b';

insert into public.friendships (requester_id, addressee_id, status, blocked_by) values
  ('aaaaaaaa-0000-0000-0000-00000000e001', 'bbbbbbbb-0000-0000-0000-00000000e002', 'accepted', null),
  ('aaaaaaaa-0000-0000-0000-00000000e001', 'cccccccc-0000-0000-0000-00000000e003', 'accepted', null),
  ('aaaaaaaa-0000-0000-0000-00000000e001', '77777777-0000-0000-0000-00000000e00d', 'accepted', null),
  ('bbbbbbbb-0000-0000-0000-00000000e002', 'dddddddd-0000-0000-0000-00000000e004', 'accepted', null),
  ('cccccccc-0000-0000-0000-00000000e003', 'dddddddd-0000-0000-0000-00000000e004', 'accepted', null),
  ('bbbbbbbb-0000-0000-0000-00000000e002', 'eeeeeeee-0000-0000-0000-00000000e005', 'accepted', null),
  ('bbbbbbbb-0000-0000-0000-00000000e002', 'ffffffff-0000-0000-0000-00000000e006', 'accepted', null),
  ('bbbbbbbb-0000-0000-0000-00000000e002', '11111111-0000-0000-0000-00000000e007', 'accepted', null),
  ('bbbbbbbb-0000-0000-0000-00000000e002', '22222222-0000-0000-0000-00000000e008', 'accepted', null),
  ('bbbbbbbb-0000-0000-0000-00000000e002', '33333333-0000-0000-0000-00000000e009', 'accepted', null),
  ('bbbbbbbb-0000-0000-0000-00000000e002', '44444444-0000-0000-0000-00000000e00a', 'accepted', null),
  ('bbbbbbbb-0000-0000-0000-00000000e002', '55555555-0000-0000-0000-00000000e00b', 'accepted', null),
  ('bbbbbbbb-0000-0000-0000-00000000e002', '77777777-0000-0000-0000-00000000e00d', 'accepted', null),
  ('66666666-0000-0000-0000-00000000e00c', '88888888-0000-0000-0000-00000000e00e', 'accepted', null);

insert into public.friendships (requester_id, addressee_id, status, blocked_by) values
  ('aaaaaaaa-0000-0000-0000-00000000e001', '11111111-0000-0000-0000-00000000e007', 'blocked', 'aaaaaaaa-0000-0000-0000-00000000e001'),
  ('22222222-0000-0000-0000-00000000e008', 'aaaaaaaa-0000-0000-0000-00000000e001', 'blocked', '22222222-0000-0000-0000-00000000e008'),
  ('aaaaaaaa-0000-0000-0000-00000000e001', '33333333-0000-0000-0000-00000000e009', 'pending', null),
  ('44444444-0000-0000-0000-00000000e00a', 'aaaaaaaa-0000-0000-0000-00000000e001', 'pending', null);

select tests.login_anon();
select throws_ok($$select * from public.suggested_polare()$$, '42501', null, 'logged out cannot call it');

select tests.login_as('88888888-0000-0000-0000-00000000e00e');
select is((select count(*)::int from public.suggested_polare()), 0, 'a stranger with no mutual polare gets nothing');
select is((select count(*)::int from public.profiles where id = 'dddddddd-0000-0000-0000-00000000e004'), 0, 'and still cannot read the profile of the owner suggestion');

select tests.login_as('bbbbbbbb-0000-0000-0000-00000000e002');
select is(
  (select array_agg(username order by username) from public.suggested_polare()),
  array['test_sp_conn2'],
  'a friend of the owner gets suggestions of their own, not the owner or the owner polare'
);

select tests.login_as('aaaaaaaa-0000-0000-0000-00000000e001');
select is((select count(*)::int from public.profiles where id = 'eeeeeeee-0000-0000-0000-00000000e005'), 0, 'before asking, a stranger profile is not readable');
select is(
  (select array_agg(username order by username) from public.suggested_polare()),
  array['test_sp_one', 'test_sp_two'],
  'only same-group strangers with mutual polare are suggested'
);
select is((select mutual_count from public.suggested_polare() where username = 'test_sp_two'), 2, 'the count is the number of mutual polare');
select is((select mutual_count from public.suggested_polare() where username = 'test_sp_one'), 1, 'one mutual polare counts as one');
select is((select username from public.suggested_polare() limit 1), 'test_sp_two', 'most mutual polare comes first');
select is((select count(*)::int from public.suggested_polare() where username = 'test_sp_teen'), 0, 'the other age group is left out');
select is((select count(*)::int from public.suggested_polare() where username in ('test_sp_blocked', 'test_sp_blocker')), 0, 'blocked either way is left out');
select is((select count(*)::int from public.suggested_polare() where username in ('test_sp_pending', 'test_sp_incoming')), 0, 'a pending request either way is left out');
select is((select count(*)::int from public.suggested_polare() where username in ('test_sp_direct', 'test_sp_conn1', 'user_55555555', 'test_sp_owner')), 0, 'existing polare, someone without a username and the caller are left out');
select is((select count(*)::int from public.profiles where id = 'dddddddd-0000-0000-0000-00000000e004'), 1, 'a suggested person can be opened afterwards');
select is((select count(*)::int from public.profiles where id = 'ffffffff-0000-0000-0000-00000000e006'), 0, 'someone who was not suggested stays unreadable');
select is((select count(*)::int from public.profiles where id = '66666666-0000-0000-0000-00000000e00c'), 0, 'a stranger with no mutual polare stays unreadable');

select tests.logout();
select tests.create_user('99999999-0000-0000-0000-00000000e0a1', 'test_cap_owner', 'CapOwner', 30);
select tests.create_user('99999998-0000-0000-0000-00000000e0a2', 'test_cap_conn', 'CapConn', 30);
select tests.create_user((lpad(i::text, 8, '0') || '-0000-0000-0000-00000000e0b0')::uuid, 'test_cap_' || i, 'Cap' || i, 30)
from generate_series(1, 12) i;
insert into public.friendships (requester_id, addressee_id, status)
select '99999999-0000-0000-0000-00000000e0a1', '99999998-0000-0000-0000-00000000e0a2', 'accepted';
insert into public.friendships (requester_id, addressee_id, status)
select '99999998-0000-0000-0000-00000000e0a2', (lpad(i::text, 8, '0') || '-0000-0000-0000-00000000e0b0')::uuid, 'accepted'
from generate_series(1, 12) i;
select tests.login_as('99999999-0000-0000-0000-00000000e0a1');
select is((select count(*)::int from public.suggested_polare()), 10, 'at most ten people are suggested');

select * from finish();
rollback;
