begin;

select plan(18);

select tests.create_user('b1000001-0000-0000-0000-000000000001', 'test_reply_owner', 'ReplyOwner');
select tests.create_user('b1000002-0000-0000-0000-000000000001', 'test_reply_friend', 'ReplyFriend');
select tests.create_user('b1000003-0000-0000-0000-000000000001', 'test_reply_stranger', 'ReplyStranger');
select tests.create_user('b1000004-0000-0000-0000-000000000001', 'test_reply_pest', 'ReplyPest');
select tests.create_user('b1000005-0000-0000-0000-000000000001', 'test_reply_joiner', 'ReplyJoiner');
select tests.create_user('b1000006-0000-0000-0000-000000000001', 'test_reply_clearer', 'ReplyClearer');

insert into public.friendships (requester_id, addressee_id, status) values
  ('b1000001-0000-0000-0000-000000000001', 'b1000002-0000-0000-0000-000000000001', 'accepted');

insert into public.friendships (requester_id, addressee_id, status, blocked_by) values
  ('b1000001-0000-0000-0000-000000000001', 'b1000004-0000-0000-0000-000000000001', 'blocked',
   'b1000001-0000-0000-0000-000000000001');

insert into public.conversations (id, is_group, name) values
  ('b1000000-1111-0000-0000-000000000001', false, null),
  ('b1000000-1111-0000-0000-000000000002', true, 'Svarsgruppen');

insert into public.conversation_members (conversation_id, user_id, last_read_at) values
  ('b1000000-1111-0000-0000-000000000001', 'b1000001-0000-0000-0000-000000000001', now() - interval '1 hour'),
  ('b1000000-1111-0000-0000-000000000001', 'b1000002-0000-0000-0000-000000000001', now() - interval '1 hour'),
  ('b1000000-1111-0000-0000-000000000002', 'b1000001-0000-0000-0000-000000000001', now() - interval '1 hour'),
  ('b1000000-1111-0000-0000-000000000002', 'b1000002-0000-0000-0000-000000000001', now() - interval '1 hour'),
  ('b1000000-1111-0000-0000-000000000002', 'b1000004-0000-0000-0000-000000000001', now() - interval '1 hour');

insert into public.messages (id, conversation_id, sender_id, body, created_at) values
  ('b1000000-2222-0000-0000-000000000001', 'b1000000-1111-0000-0000-000000000001', 'b1000001-0000-0000-0000-000000000001', 'Original', now() - interval '10 minutes'),
  ('b1000000-2222-0000-0000-000000000002', 'b1000000-1111-0000-0000-000000000002', 'b1000002-0000-0000-0000-000000000001', 'Från kompisen', now() - interval '10 minutes'),
  ('b1000000-2222-0000-0000-000000000003', 'b1000000-1111-0000-0000-000000000002', 'b1000004-0000-0000-0000-000000000001', 'Från den blockerade', now() - interval '10 minutes'),
  ('b1000000-2222-0000-0000-000000000004', 'b1000000-1111-0000-0000-000000000002', 'b1000001-0000-0000-0000-000000000001', 'Från ägaren', now() - interval '10 minutes');

insert into public.conversation_members (conversation_id, user_id, last_read_at, added_at) values
  ('b1000000-1111-0000-0000-000000000002', 'b1000005-0000-0000-0000-000000000001', now() - interval '1 hour', now() - interval '5 minutes');

insert into public.conversation_members (conversation_id, user_id, last_read_at) values
  ('b1000000-1111-0000-0000-000000000002', 'b1000006-0000-0000-0000-000000000001', now() - interval '1 hour');

insert into public.conversation_clears (conversation_id, user_id, cleared_at) values
  ('b1000000-1111-0000-0000-000000000002', 'b1000006-0000-0000-0000-000000000001', now() - interval '5 minutes');

insert into public.messages (id, conversation_id, sender_id, body, created_at) values
  ('b1000000-2222-0000-0000-000000000005', 'b1000000-1111-0000-0000-000000000002', 'b1000001-0000-0000-0000-000000000001', 'Efter att de kom och rensade', now() - interval '1 minute');

select tests.login_anon();
select throws_ok(
  $$ insert into public.messages (conversation_id, sender_id, body, reply_to_id)
     values ('b1000000-1111-0000-0000-000000000001', 'b1000001-0000-0000-0000-000000000001', 'svar', 'b1000000-2222-0000-0000-000000000001') $$,
  '42501',
  null,
  'logged out cannot send a reply'
);
select tests.logout();

select tests.login_as('b1000003-0000-0000-0000-000000000001');
select throws_ok(
  $$ insert into public.messages (conversation_id, sender_id, body, reply_to_id)
     values ('b1000000-1111-0000-0000-000000000001', 'b1000003-0000-0000-0000-000000000001', 'svar', 'b1000000-2222-0000-0000-000000000001') $$,
  '42501',
  null,
  'a stranger cannot reply into a conversation they are not in'
);
select is(
  (select count(*)::int from public.messages where reply_to_id is not null),
  0,
  'a stranger sees no replies'
);

select tests.login_as('b1000002-0000-0000-0000-000000000001');
select lives_ok(
  $$ insert into public.messages (id, conversation_id, sender_id, body, reply_to_id)
     values ('b1000000-3333-0000-0000-000000000001', 'b1000000-1111-0000-0000-000000000001', 'b1000002-0000-0000-0000-000000000001', 'svar', 'b1000000-2222-0000-0000-000000000001') $$,
  'a friend can reply to a message in the same conversation'
);
select throws_ok(
  $$ insert into public.messages (conversation_id, sender_id, body, reply_to_id)
     values ('b1000000-1111-0000-0000-000000000002', 'b1000002-0000-0000-0000-000000000001', 'svar', 'b1000000-2222-0000-0000-000000000001') $$,
  '42501',
  null,
  'a reply to a message in another conversation is refused'
);

select tests.login_as('b1000001-0000-0000-0000-000000000001');
select is(
  (select reply_to_id from public.messages where id = 'b1000000-3333-0000-0000-000000000001'),
  'b1000000-2222-0000-0000-000000000001'::uuid,
  'the owner reads the reply with its original id'
);
select lives_ok(
  $$ insert into public.messages (conversation_id, sender_id, body, reply_to_id)
     values ('b1000000-1111-0000-0000-000000000001', 'b1000001-0000-0000-0000-000000000001', 'svar på mig själv', 'b1000000-2222-0000-0000-000000000001') $$,
  'the owner can reply to their own message'
);

select is(
  (select count(*)::int from public.messages where id = 'b1000000-2222-0000-0000-000000000003'),
  0,
  'the blocker cannot read the blocked person''s original, so a quote of it shows as gone'
);
select throws_ok(
  $$ insert into public.messages (conversation_id, sender_id, body, reply_to_id)
     values ('b1000000-1111-0000-0000-000000000002', 'b1000001-0000-0000-0000-000000000001', 'svar', 'b1000000-2222-0000-0000-000000000003') $$,
  '42501',
  null,
  'the blocker cannot reply to a message they cannot see'
);

select tests.login_as('b1000004-0000-0000-0000-000000000001');
select lives_ok(
  $$ insert into public.messages (id, conversation_id, sender_id, body, reply_to_id)
     values ('b1000000-3333-0000-0000-000000000002', 'b1000000-1111-0000-0000-000000000002', 'b1000004-0000-0000-0000-000000000001', 'svar', 'b1000000-2222-0000-0000-000000000004') $$,
  'the blocked person can still reply to the blocker in a shared group'
);

select tests.login_as('b1000001-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from public.messages where id = 'b1000000-3333-0000-0000-000000000002'),
  0,
  'the blocker does not see the blocked person''s reply'
);

select lives_ok(
  $$ select public.unsend_message('b1000000-2222-0000-0000-000000000001') $$,
  'the owner unsends the original'
);

select tests.login_as('b1000002-0000-0000-0000-000000000001');
select results_eq(
  $$ select reply_to_id is null from public.messages where id = 'b1000000-3333-0000-0000-000000000001' $$,
  $$ values (true) $$,
  'the reply stays and its quote link is cleared when the original is unsent'
);

select tests.login_as('b1000005-0000-0000-0000-000000000001');
select throws_ok(
  $$ insert into public.messages (conversation_id, sender_id, body, reply_to_id)
     values ('b1000000-1111-0000-0000-000000000002', 'b1000005-0000-0000-0000-000000000001', 'svar', 'b1000000-2222-0000-0000-000000000004') $$,
  '42501',
  null,
  'a member cannot reply to a message from before they joined the group'
);
select lives_ok(
  $$ insert into public.messages (conversation_id, sender_id, body, reply_to_id)
     values ('b1000000-1111-0000-0000-000000000002', 'b1000005-0000-0000-0000-000000000001', 'svar', 'b1000000-2222-0000-0000-000000000005') $$,
  'a member can reply to a message from after they joined the group'
);

select tests.login_as('b1000006-0000-0000-0000-000000000001');
select throws_ok(
  $$ insert into public.messages (conversation_id, sender_id, body, reply_to_id)
     values ('b1000000-1111-0000-0000-000000000002', 'b1000006-0000-0000-0000-000000000001', 'svar', 'b1000000-2222-0000-0000-000000000004') $$,
  '42501',
  null,
  'a member cannot reply to a message from before they cleared the chat'
);
select lives_ok(
  $$ insert into public.messages (conversation_id, sender_id, body, reply_to_id)
     values ('b1000000-1111-0000-0000-000000000002', 'b1000006-0000-0000-0000-000000000001', 'svar', 'b1000000-2222-0000-0000-000000000005') $$,
  'a member can reply to a message from after they cleared the chat'
);

select tests.logout();
select throws_ok(
  $$ insert into public.messages (conversation_id, sender_id, body, reply_to_id)
     values ('b1000000-1111-0000-0000-000000000002', 'b1000002-0000-0000-0000-000000000001', 'svar', 'b1000000-2222-0000-0000-000000000004'),
            ('b1000000-1111-0000-0000-000000000001', 'b1000002-0000-0000-0000-000000000001', 'svar', 'b1000000-2222-0000-0000-000000000004') $$,
  '23503',
  null,
  'the database itself refuses a cross-conversation reply, even without the policy'
);

select * from finish();
rollback;
