begin;

select plan(8);

select tests.create_user('c4000001-0000-0000-0000-000000000001', 'test_dc_owner', 'DcOwner');
select tests.create_user('c4000002-0000-0000-0000-000000000001', 'test_dc_friend', 'DcFriend');
select tests.create_user('c4000003-0000-0000-0000-000000000001', 'test_dc_stranger', 'DcStranger');

insert into public.friendships (requester_id, addressee_id, status) values
  ('c4000001-0000-0000-0000-000000000001', 'c4000002-0000-0000-0000-000000000001', 'accepted');

insert into realtime.messages (topic, extension, payload, event, private) values
  ('db:feed-new-posts:r1', 'broadcast', '{}', 'probe', true),
  ('other:feed-new-posts:r1', 'broadcast', '{}', 'probe', true);

select is(
  (select roles from pg_policies where schemaname = 'realtime' and tablename = 'messages' and policyname = 'signed-in users join table change channels'),
  '{authenticated}'::name[],
  'the table change channel policy is scoped to signed-in users'
);

select set_config('realtime.topic', 'db:feed-new-posts:r1', true);

select tests.login_as('c4000001-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from realtime.messages where topic = 'db:feed-new-posts:r1'),
  1,
  'the owner can join a table change channel'
);
select throws_ok(
  $$insert into realtime.messages (topic, extension, payload, event, private) values ('db:feed-new-posts:r1', 'broadcast', '{}', 'probe', true)$$,
  '42501',
  null,
  'no one can send on a table change channel'
);

select tests.login_as('c4000002-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from realtime.messages where topic = 'db:feed-new-posts:r1'),
  1,
  'a friend can join a table change channel'
);

select tests.login_as('c4000003-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from realtime.messages where topic = 'db:feed-new-posts:r1'),
  1,
  'a stranger can join a table change channel; table rows stay behind each table''s RLS'
);

select set_config('realtime.topic', 'other:feed-new-posts:r1', true);
select is(
  (select count(*)::int from realtime.messages where topic = 'other:feed-new-posts:r1'),
  0,
  'a topic without db: stays closed'
);

select set_config('realtime.topic', 'db:feed-new-posts:r1', true);
select tests.login_anon();
select is(
  (select count(*)::int from realtime.messages where topic = 'db:feed-new-posts:r1'),
  0,
  'a logged-out caller cannot join a table change channel'
);
select throws_ok(
  $$insert into realtime.messages (topic, extension, payload, event, private) values ('db:feed-new-posts:r1', 'broadcast', '{}', 'probe', true)$$,
  '42501',
  null,
  'a logged-out caller cannot send on a table change channel'
);

select * from finish();
rollback;
