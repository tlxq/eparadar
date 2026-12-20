begin;

select plan(12);

select tests.create_user('a8000001-0000-0000-0000-000000000001', 'test_hide_owner', 'HideOwner');
select tests.create_user('a8000002-0000-0000-0000-000000000001', 'test_hide_friend', 'HideFriend');
select tests.create_user('a8000003-0000-0000-0000-000000000001', 'test_hide_pest', 'HidePest');
select tests.create_user('a8000004-0000-0000-0000-000000000001', 'test_hide_stranger', 'HideStranger');

insert into public.friendships (requester_id, addressee_id, status) values
  ('a8000001-0000-0000-0000-000000000001', 'a8000002-0000-0000-0000-000000000001', 'accepted');

insert into public.friendships (requester_id, addressee_id, status, blocked_by) values
  ('a8000001-0000-0000-0000-000000000001', 'a8000003-0000-0000-0000-000000000001', 'blocked',
   'a8000001-0000-0000-0000-000000000001');

insert into public.conversations (id, is_group, name) values
  ('a8000000-1111-0000-0000-000000000001', true, 'Skrotnissarna');

insert into public.conversation_members (conversation_id, user_id) values
  ('a8000000-1111-0000-0000-000000000001', 'a8000001-0000-0000-0000-000000000001'),
  ('a8000000-1111-0000-0000-000000000001', 'a8000002-0000-0000-0000-000000000001'),
  ('a8000000-1111-0000-0000-000000000001', 'a8000003-0000-0000-0000-000000000001');

insert into public.messages (id, conversation_id, sender_id, body) values
  ('a8000000-2222-0000-0000-000000000001', 'a8000000-1111-0000-0000-000000000001', 'a8000002-0000-0000-0000-000000000001', 'Hej från kompisen'),
  ('a8000000-2222-0000-0000-000000000002', 'a8000000-1111-0000-0000-000000000001', 'a8000003-0000-0000-0000-000000000001', 'Hej från den blockerade'),
  ('a8000000-2222-0000-0000-000000000003', 'a8000000-1111-0000-0000-000000000001', 'a8000001-0000-0000-0000-000000000001', 'Hej från mig');

insert into public.message_reactions (message_id, user_id, emoji) values
  ('a8000000-2222-0000-0000-000000000001', 'a8000003-0000-0000-0000-000000000001', '🔥'),
  ('a8000000-2222-0000-0000-000000000001', 'a8000002-0000-0000-0000-000000000001', '❤️');

select tests.login_anon();
select throws_ok(
  $$ select count(*) from public.messages $$,
  '42501',
  null,
  'logged out cannot read messages'
);
select tests.logout();

select tests.login_as('a8000004-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from public.messages),
  0,
  'a stranger sees no group messages'
);

select tests.login_as('a8000002-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from public.messages),
  3,
  'a friend in the group sees every message, including the blocked person''s'
);

select tests.login_as('a8000003-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from public.messages),
  3,
  'the blocked person still sees the whole group, including the blocker''s messages'
);
select is(
  private.is_blocked_by_me('a8000001-0000-0000-0000-000000000001'),
  false,
  'the blocked person has not blocked the blocker'
);

select tests.login_as('a8000001-0000-0000-0000-000000000001');
select is(
  (select string_agg(body, '|' order by body) from public.messages),
  'Hej från kompisen|Hej från mig',
  'the blocker sees the group without the blocked person''s messages'
);
select is(
  (select count(*)::int from public.messages
   where sender_id = 'a8000003-0000-0000-0000-000000000001'),
  0,
  'the blocked person''s messages are hidden by sender'
);
select is(
  (select count(*)::int from public.conversation_members
   where conversation_id = 'a8000000-1111-0000-0000-000000000001'),
  3,
  'the blocker stays in the group with every member'
);
select is(
  (select string_agg(emoji, ',') from public.message_reactions),
  '❤️',
  'the blocked person''s reactions are hidden for the blocker'
);
select lives_ok(
  $$ insert into public.messages (conversation_id, sender_id, body)
     values ('a8000000-1111-0000-0000-000000000001', 'a8000001-0000-0000-0000-000000000001', 'Jag skriver kvar') $$,
  'the blocker can still post in the group'
);
select is(
  private.is_blocked_by_me('a8000003-0000-0000-0000-000000000001'),
  true,
  'the blocker has blocked the person'
);

select tests.login_anon();
select throws_ok(
  $$ select private.is_blocked_by_me('a8000003-0000-0000-0000-000000000001') $$,
  '42501',
  null,
  'logged out cannot call the block lookup'
);

select * from finish();
rollback;
