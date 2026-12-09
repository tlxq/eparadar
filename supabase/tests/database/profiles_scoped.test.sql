begin;

select plan(11);

select tests.create_user('d1000001-0000-0000-0000-000000000001', 'test-ps-owner', 'PsOwner');
select tests.create_user('d2000002-0000-0000-0000-000000000002', 'test-ps-peer', 'PsPeer');
select tests.create_user('d3000003-0000-0000-0000-000000000003', 'test-ps-adult', 'PsAdult');
select tests.create_user('d4000004-0000-0000-0000-000000000004', 'test-ps-oldfriend', 'PsOldFriend');
select tests.create_user('d5000005-0000-0000-0000-000000000005', 'test-ps-chatmate', 'PsChatMate');
select tests.create_user('d6000006-0000-0000-0000-000000000006', 'test-ps-blocker', 'PsBlocker');
select tests.create_user('d7000007-0000-0000-0000-000000000007', 'test-ps-admin', 'PsAdmin');

update public.user_ages set birth_year = extract(year from current_date)::smallint - 16
  where user_id in ('d1000001-0000-0000-0000-000000000001', 'd2000002-0000-0000-0000-000000000002', 'd6000006-0000-0000-0000-000000000006');
update public.user_ages set birth_year = extract(year from current_date)::smallint - 30
  where user_id in ('d3000003-0000-0000-0000-000000000003', 'd4000004-0000-0000-0000-000000000004', 'd5000005-0000-0000-0000-000000000005', 'd7000007-0000-0000-0000-000000000007');

insert into public.admins (user_id) values ('d7000007-0000-0000-0000-000000000007');

insert into public.friendships (requester_id, addressee_id, status) values
  ('d1000001-0000-0000-0000-000000000001', 'd4000004-0000-0000-0000-000000000004', 'accepted');
insert into public.friendships (requester_id, addressee_id, status, blocked_by) values
  ('d6000006-0000-0000-0000-000000000006', 'd1000001-0000-0000-0000-000000000001', 'blocked', 'd6000006-0000-0000-0000-000000000006');

insert into public.conversations (id, is_group) values ('f0000000-0000-0000-0000-0000000000d1', true);
insert into public.conversation_members (conversation_id, user_id, role) values
  ('f0000000-0000-0000-0000-0000000000d1', 'd1000001-0000-0000-0000-000000000001', 'admin'),
  ('f0000000-0000-0000-0000-0000000000d1', 'd5000005-0000-0000-0000-000000000005', 'member');

select tests.login_anon();
select throws_ok($$select count(*) from public.profiles$$, '42501', null, 'logged out cannot read profiles');

select tests.login_as('d1000001-0000-0000-0000-000000000001');
select is((select count(*)::int from public.profiles where id = 'd1000001-0000-0000-0000-000000000001'), 1, 'the owner reads their own profile');
select is((select count(*)::int from public.profiles where id = 'd2000002-0000-0000-0000-000000000002'), 1, 'a stranger in the same age group is readable');
select is((select count(*)::int from public.profiles where id = 'd3000003-0000-0000-0000-000000000003'), 0, 'a stranger in the other age group is hidden');
select is((select count(*)::int from public.profiles where id = 'd4000004-0000-0000-0000-000000000004'), 1, 'an old friend in the other age group stays readable');
select is((select count(*)::int from public.profiles where id = 'd5000005-0000-0000-0000-000000000005'), 1, 'a chat mate in the other age group stays readable');
select is((select count(*)::int from public.profiles where id = 'd6000006-0000-0000-0000-000000000006'), 0, 'someone who blocked you is hidden');

select tests.login_as('d6000006-0000-0000-0000-000000000006');
select is((select count(*)::int from public.profiles where id = 'd1000001-0000-0000-0000-000000000001'), 1, 'the blocker still sees who they blocked');

select tests.login_as('d3000003-0000-0000-0000-000000000003');
select is((select count(*)::int from public.profiles where id = 'd1000001-0000-0000-0000-000000000001'), 0, 'an adult stranger cannot read a minor profile');

select tests.login_as('d4000004-0000-0000-0000-000000000004');
select is((select count(*)::int from public.profiles where id = 'd1000001-0000-0000-0000-000000000001'), 1, 'a friend reads the profile');

select tests.login_as('d7000007-0000-0000-0000-000000000007');
select is((select count(*)::int from public.profiles where id = 'd1000001-0000-0000-0000-000000000001'), 1, 'an admin reads any profile');

select * from finish();
rollback;
