begin;

select plan(13);

select tests.create_user('c1000001-0000-0000-0000-000000000001', 'test_clear_owner', 'ClearOwner');
select tests.create_user('c2000002-0000-0000-0000-000000000001', 'test_clear_friend', 'ClearFriend');
select tests.create_user('c3000003-0000-0000-0000-000000000001', 'test_clear_stranger', 'ClearStranger');

insert into public.conversations (id, is_group, name) values
  ('c1000000-1111-0000-0000-000000000001', false, null),
  ('c1000000-1111-0000-0000-000000000002', true, 'Gänget');

insert into public.conversation_members (conversation_id, user_id) values
  ('c1000000-1111-0000-0000-000000000001', 'c1000001-0000-0000-0000-000000000001'),
  ('c1000000-1111-0000-0000-000000000001', 'c2000002-0000-0000-0000-000000000001'),
  ('c1000000-1111-0000-0000-000000000002', 'c1000001-0000-0000-0000-000000000001'),
  ('c1000000-1111-0000-0000-000000000002', 'c2000002-0000-0000-0000-000000000001');

insert into public.friendships (requester_id, addressee_id, status) values
  ('c1000001-0000-0000-0000-000000000001', 'c2000002-0000-0000-0000-000000000001', 'accepted');

insert into public.messages (conversation_id, sender_id, body, created_at) values
  ('c1000000-1111-0000-0000-000000000001', 'c1000001-0000-0000-0000-000000000001', 'före 1', now() - interval '2 hours'),
  ('c1000000-1111-0000-0000-000000000001', 'c2000002-0000-0000-0000-000000000001', 'före 2', now() - interval '1 hour');

select tests.login_anon();

select throws_ok(
  $$ select public.clear_conversation('c1000000-1111-0000-0000-000000000001') $$,
  '42501',
  null,
  'logged out cannot clear a chat'
);

select tests.login_as('c3000003-0000-0000-0000-000000000001');

select throws_ok(
  $$ select public.clear_conversation('c1000000-1111-0000-0000-000000000001') $$,
  'Du är inte med i den här chatten.',
  'a stranger cannot clear someone else''s chat'
);

select is(
  (select count(*)::int from public.conversation_clears),
  0,
  'a stranger sees no clears'
);

select tests.login_as('c1000001-0000-0000-0000-000000000001');

select throws_ok(
  $$ select public.clear_conversation('c1000000-1111-0000-0000-000000000002') $$,
  'Du kan bara radera enskilda chattar.',
  'a group chat cannot be cleared, only left'
);

select is(
  (select count(*)::int from public.messages where conversation_id = 'c1000000-1111-0000-0000-000000000001'),
  2,
  'the owner sees the messages before clearing'
);

select lives_ok(
  $$ select public.clear_conversation('c1000000-1111-0000-0000-000000000001') $$,
  'the owner can clear their own view of a one-to-one chat'
);

select is(
  (select count(*)::int from public.messages where conversation_id = 'c1000000-1111-0000-0000-000000000001'),
  0,
  'the owner no longer sees the older messages'
);

select tests.login_as('c2000002-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.messages where conversation_id = 'c1000000-1111-0000-0000-000000000001'),
  2,
  'the other member still sees every message'
);

select is(
  (select count(*)::int from public.conversation_clears),
  0,
  'the other member cannot see that the chat was cleared'
);

select tests.logout();

insert into public.messages (conversation_id, sender_id, body, created_at) values
  ('c1000000-1111-0000-0000-000000000001', 'c2000002-0000-0000-0000-000000000001', 'efter', now() + interval '1 minute');

select tests.login_as('c1000001-0000-0000-0000-000000000001');

select is(
  (select array_agg(body) from public.messages where conversation_id = 'c1000000-1111-0000-0000-000000000001'),
  array['efter'],
  'a new message brings the chat back with only the newer messages'
);

select is(
  (select count(*)::int from public.conversation_clears),
  1,
  'the owner reads their own clear'
);

select tests.login_as('c2000002-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.messages where conversation_id = 'c1000000-1111-0000-0000-000000000001'),
  3,
  'the other member sees all three messages'
);

select tests.login_anon();

select throws_ok(
  $$ select count(*) from public.messages where conversation_id = 'c1000000-1111-0000-0000-000000000001' $$,
  '42501',
  null,
  'logged out cannot read messages'
);

select * from finish();

rollback;
