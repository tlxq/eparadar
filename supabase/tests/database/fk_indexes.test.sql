begin;

select plan(24);

select is(
  (select count(*)::int
   from pg_constraint c
   where c.contype = 'f'
     and c.connamespace = 'public'::regnamespace
     and not exists (
       select 1 from pg_index i
       where i.indrelid = c.conrelid
         and (i.indkey::int2[])[0:array_length(c.conkey, 1) - 1] = c.conkey
     )),
  0,
  'every foreign key in public has an index that starts with its columns'
);

select has_index('public', 'friendships', 'friendships_blocked_by_idx', 'blocked_by', 'friendships.blocked_by is indexed');
select has_index('public', 'analytics_events', 'analytics_events_user_id_idx', 'user_id', 'analytics_events.user_id is indexed');
select has_index('public', 'cars', 'cars_owner_id_idx', 'owner_id', 'cars.owner_id is indexed');
select has_index('public', 'meetup_checkins', 'meetup_checkins_user_id_idx', 'user_id', 'meetup_checkins.user_id is indexed');
select has_index('public', 'meetup_interests', 'meetup_interests_user_id_idx', 'user_id', 'meetup_interests.user_id is indexed');
select has_index('public', 'meetup_invites', 'meetup_invites_invitee_id_idx', 'invitee_id', 'meetup_invites.invitee_id is indexed');
select has_index('public', 'meetup_invites', 'meetup_invites_inviter_id_idx', 'inviter_id', 'meetup_invites.inviter_id is indexed');
select has_index('public', 'post_comments', 'post_comments_post_id_idx', ARRAY['post_id', 'created_at'], 'post_comments.post_id is indexed');
select has_index('public', 'post_comments', 'post_comments_author_id_idx', 'author_id', 'post_comments.author_id is indexed');
select has_index('public', 'meetups', 'meetups_creator_id_idx', 'creator_id', 'meetups.creator_id is indexed');
select has_index('public', 'message_reactions', 'message_reactions_user_id_idx', 'user_id', 'message_reactions.user_id is indexed');
select has_index('public', 'messages', 'messages_sender_id_idx', 'sender_id', 'messages.sender_id is indexed');
select has_index('public', 'messages', 'messages_post_id_idx', 'post_id', 'messages.post_id is indexed');
select has_index('public', 'posts', 'posts_author_id_idx', 'author_id', 'posts.author_id is indexed');
select has_index('public', 'posts', 'posts_car_id_idx', 'car_id', 'posts.car_id is indexed');
select has_index('public', 'reports', 'reports_reported_user_id_idx', 'reported_user_id', 'reports.reported_user_id is indexed');
select has_index('public', 'spot_photos', 'spot_photos_author_id_idx', 'author_id', 'spot_photos.author_id is indexed');

select fk_ok('public', 'messages', 'post_id', 'public', 'posts', 'id', 'messages.post_id points at posts.id');

select tests.create_user('68f10001-0000-0000-0000-000000000001', 'test_fk_alice', 'FkAlice');
select tests.create_user('68f10002-0000-0000-0000-000000000001', 'test_fk_bob', 'FkBob');
select tests.create_user('68f10003-0000-0000-0000-000000000001', 'test_fk_carol', 'FkCarol');

insert into public.friendships (requester_id, addressee_id, status) values
  ('68f10001-0000-0000-0000-000000000001', '68f10002-0000-0000-0000-000000000001', 'accepted');

insert into public.posts (id, author_id, body) values
  ('68f100a1-0000-0000-0000-000000000001', '68f10001-0000-0000-0000-000000000001', 'Ny fälg');

insert into public.conversations (id, is_group) values
  ('68f100c1-0000-0000-0000-000000000001', false);

insert into public.conversation_members (conversation_id, user_id) values
  ('68f100c1-0000-0000-0000-000000000001', '68f10001-0000-0000-0000-000000000001'),
  ('68f100c1-0000-0000-0000-000000000001', '68f10002-0000-0000-0000-000000000001');

insert into public.messages (id, conversation_id, sender_id, body, post_id) values
  ('68f100d1-0000-0000-0000-000000000001', '68f100c1-0000-0000-0000-000000000001',
   '68f10001-0000-0000-0000-000000000001', '', '68f100a1-0000-0000-0000-000000000001');

select throws_ok(
  $$insert into public.messages (conversation_id, sender_id, body, post_id)
    values ('68f100c1-0000-0000-0000-000000000001', '68f10001-0000-0000-0000-000000000001', 'hej',
            '68f100a1-0000-0000-0000-0000000000ff')$$,
  '23503',
  null,
  'A message cannot point at a post that does not exist'
);

select tests.login_anon();
select throws_ok('select count(*) from public.messages', '42501', null, 'Logged out cannot read messages');

select tests.login_as('68f10003-0000-0000-0000-000000000001');
select is((select count(*)::int from public.messages), 0, 'A stranger sees no messages');

select tests.login_as('68f10002-0000-0000-0000-000000000001');
select is((select count(*)::int from public.messages), 1, 'A friend in the chat sees the shared post message');

select tests.login_as('68f10001-0000-0000-0000-000000000001');
delete from public.posts where id = '68f100a1-0000-0000-0000-000000000001';

select is(
  (select count(*)::int from public.messages where post_id = '68f100a1-0000-0000-0000-000000000001'),
  0,
  'The owner deleting the post removes the messages that shared it'
);

select * from finish();
rollback;
