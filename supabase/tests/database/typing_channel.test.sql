begin;

select plan(9);

select tests.create_user('c3000001-0000-0000-0000-000000000001', 'test_tc_owner', 'TcOwner');
select tests.create_user('c3000002-0000-0000-0000-000000000001', 'test_tc_member', 'TcMember');
select tests.create_user('c3000003-0000-0000-0000-000000000001', 'test_tc_stranger', 'TcStranger');

insert into public.conversations (id, is_group, name) values
  ('c3000000-1111-0000-0000-000000000001', true, 'Skrivtest');

insert into public.conversation_members (conversation_id, user_id, role) values
  ('c3000000-1111-0000-0000-000000000001', 'c3000001-0000-0000-0000-000000000001', 'admin'),
  ('c3000000-1111-0000-0000-000000000001', 'c3000002-0000-0000-0000-000000000001', 'member');

select is(
  (select count(*)::int from pg_policies where schemaname = 'realtime' and tablename = 'messages' and policyname like '%typing%' and roles = '{authenticated}'),
  2,
  'the typing policies are scoped to signed-in users'
);

select set_config('realtime.topic', 'typing:c3000000-1111-0000-0000-000000000001', true);

select tests.login_as('c3000001-0000-0000-0000-000000000001');
select lives_ok(
  $$insert into realtime.messages (topic, extension, payload, event, private) values ('typing:c3000000-1111-0000-0000-000000000001', 'broadcast', '{}', 'typing', true)$$,
  'the owner can send typing in their conversation'
);
select is(
  (select count(*)::int from realtime.messages where topic = 'typing:c3000000-1111-0000-0000-000000000001'),
  1,
  'the owner can receive typing in their conversation'
);

select tests.login_as('c3000002-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from realtime.messages where topic = 'typing:c3000000-1111-0000-0000-000000000001'),
  1,
  'a member can receive typing in their conversation'
);
select lives_ok(
  $$insert into realtime.messages (topic, extension, payload, event, private) values ('typing:c3000000-1111-0000-0000-000000000001', 'broadcast', '{}', 'typing', true)$$,
  'a member can send typing in their conversation'
);

select tests.login_as('c3000003-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from realtime.messages where topic = 'typing:c3000000-1111-0000-0000-000000000001'),
  0,
  'a stranger receives no typing'
);
select throws_ok(
  $$insert into realtime.messages (topic, extension, payload, event, private) values ('typing:c3000000-1111-0000-0000-000000000001', 'broadcast', '{}', 'typing', true)$$,
  '42501',
  null,
  'a stranger cannot send typing'
);

select tests.login_anon();
select is(
  (select count(*)::int from realtime.messages where topic = 'typing:c3000000-1111-0000-0000-000000000001'),
  0,
  'a logged-out caller receives no typing'
);
select throws_ok(
  $$insert into realtime.messages (topic, extension, payload, event, private) values ('typing:c3000000-1111-0000-0000-000000000001', 'broadcast', '{}', 'typing', true)$$,
  '42501',
  null,
  'a logged-out caller cannot send typing'
);

select * from finish();
rollback;
