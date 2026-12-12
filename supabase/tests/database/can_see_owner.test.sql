begin;

select plan(12);

select tests.create_user('c5000001-0000-0000-0000-000000000001', 'test_cso_me', 'CsoMe');
select tests.create_user('c5000002-0000-0000-0000-000000000001', 'test_cso_friend', 'CsoFriend');
select tests.create_user('c5000003-0000-0000-0000-000000000001', 'test_cso_stranger', 'CsoStranger');
select tests.create_user('c5000004-0000-0000-0000-000000000001', 'test_cso_blocked', 'CsoBlocked');

insert into public.friendships (requester_id, addressee_id, status, blocked_by) values
  ('c5000001-0000-0000-0000-000000000001', 'c5000002-0000-0000-0000-000000000001', 'accepted', null),
  ('c5000001-0000-0000-0000-000000000001', 'c5000004-0000-0000-0000-000000000001', 'blocked', 'c5000001-0000-0000-0000-000000000001');

insert into public.posts (author_id, body) values
  ('c5000001-0000-0000-0000-000000000001', 'cso own post'),
  ('c5000002-0000-0000-0000-000000000001', 'cso friend post'),
  ('c5000003-0000-0000-0000-000000000001', 'cso stranger post'),
  ('c5000004-0000-0000-0000-000000000001', 'cso blocked post');

insert into public.spots (creator_id, kind, name, lat, lng) values
  ('c5000001-0000-0000-0000-000000000001', 'ragg', 'Torget', 59.33, 18.07);

select tests.login_as('c5000001-0000-0000-0000-000000000001');

select ok(public.can_see_owner('c5000001-0000-0000-0000-000000000001'), 'the owner sees their own data');
select ok(public.can_see_owner('c5000002-0000-0000-0000-000000000001'), 'a friend''s data is visible');
select ok(not public.can_see_owner('c5000003-0000-0000-0000-000000000001'), 'a stranger''s data is not');
select ok(not public.can_see_owner('c5000004-0000-0000-0000-000000000001'), 'a blocked user''s data is not');

select is(
  (select array_agg(body order by body) from public.posts where body like 'cso %'),
  array['cso friend post', 'cso own post'],
  'the owner reads their own and a friend''s posts'
);

select tests.login_as('c5000002-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.spots where creator_id = 'c5000001-0000-0000-0000-000000000001'),
  1,
  'a friend sees the owner''s live spot'
);

select tests.login_as('c5000003-0000-0000-0000-000000000001');

select ok(not public.can_see_owner('c5000001-0000-0000-0000-000000000001'), 'to a stranger the owner is hidden');

select is(
  (select count(*)::int from public.posts where body in ('cso own post', 'cso friend post')),
  0,
  'a stranger reads no posts of the owner or the owner''s friends'
);

select is(
  (select count(*)::int from public.spots where creator_id = 'c5000001-0000-0000-0000-000000000001'),
  0,
  'a stranger sees no spot of the owner'
);

select tests.login_anon();

select throws_ok(
  $$ select public.can_see_owner('c5000001-0000-0000-0000-000000000001') $$,
  '42501',
  null,
  'logged out cannot call the helper'
);

select throws_ok(
  $$ select count(*) from public.posts $$,
  '42501',
  null,
  'logged out cannot read posts'
);

select tests.logout();

select ok(
  not has_function_privilege('anon', 'public.can_see_owner(uuid)', 'execute'),
  'anon has no execute grant on the helper'
);

select * from finish();
rollback;
