begin;

select plan(40);

select tests.create_user('a7000001-0000-0000-0000-000000000001', 'test_nt_alice', 'Alice');
select tests.create_user('b7000002-0000-0000-0000-000000000002', 'test_nt_bob', 'Bob');
select tests.create_user('c7000003-0000-0000-0000-000000000003', 'test_nt_carol', 'Carol');
select tests.create_user('d7000004-0000-0000-0000-000000000004', 'test_nt_dave', 'Dave');
select tests.create_user('e7000005-0000-0000-0000-000000000005', 'test_nt_erin', 'Erin');
select tests.create_user('f7000006-0000-0000-0000-000000000006', 'test_nt_frank', 'Frank');

delete from public.notifications;

insert into public.posts (id, author_id, body) values
  ('a7100000-0000-0000-0000-000000000001', 'a7000001-0000-0000-0000-000000000001', 'Alices inlägg'),
  ('b7100000-0000-0000-0000-000000000002', 'b7000002-0000-0000-0000-000000000002', 'Bobs inlägg');

insert into public.friendships (id, requester_id, addressee_id, status) values
  ('a7200000-0000-0000-0000-000000000001', 'b7000002-0000-0000-0000-000000000002', 'a7000001-0000-0000-0000-000000000001', 'pending'),
  ('a7200000-0000-0000-0000-000000000002', 'a7000001-0000-0000-0000-000000000001', 'c7000003-0000-0000-0000-000000000003', 'pending'),
  ('a7200000-0000-0000-0000-000000000003', 'd7000004-0000-0000-0000-000000000004', 'a7000001-0000-0000-0000-000000000001', 'pending');

update public.friendships set status = 'accepted' where id = 'a7200000-0000-0000-0000-000000000002';

insert into public.friendships (requester_id, addressee_id, status, blocked_by) values
  ('e7000005-0000-0000-0000-000000000005', 'a7000001-0000-0000-0000-000000000001', 'blocked', 'e7000005-0000-0000-0000-000000000005');

insert into public.post_comments (id, post_id, author_id, body) values
  ('a7300000-0000-0000-0000-000000000001', 'a7100000-0000-0000-0000-000000000001', 'b7000002-0000-0000-0000-000000000002', 'x'),
  ('a7300000-0000-0000-0000-000000000002', 'a7100000-0000-0000-0000-000000000001', 'c7000003-0000-0000-0000-000000000003', 'x'),
  ('a7300000-0000-0000-0000-000000000003', 'a7100000-0000-0000-0000-000000000001', 'd7000004-0000-0000-0000-000000000004', 'x'),
  ('a7300000-0000-0000-0000-000000000004', 'a7100000-0000-0000-0000-000000000001', 'e7000005-0000-0000-0000-000000000005', 'x'),
  ('a7300000-0000-0000-0000-000000000005', 'a7100000-0000-0000-0000-000000000001', 'a7000001-0000-0000-0000-000000000001', 'x');

insert into public.post_reactions (post_id, user_id, emoji) values
  ('a7100000-0000-0000-0000-000000000001', 'b7000002-0000-0000-0000-000000000002', '🔥'),
  ('a7100000-0000-0000-0000-000000000001', 'b7000002-0000-0000-0000-000000000002', '😂'),
  ('a7100000-0000-0000-0000-000000000001', 'a7000001-0000-0000-0000-000000000001', '🔥');

insert into public.meetups (id, creator_id, title, lat, lng, starts_at) values
  ('a7400000-0000-0000-0000-000000000001', 'a7000001-0000-0000-0000-000000000001', 'Häng ett', 59.0, 18.0, now() + interval '1 day'),
  ('a7400000-0000-0000-0000-000000000002', 'b7000002-0000-0000-0000-000000000002', 'Häng två', 59.0, 18.0, now() + interval '1 day');

insert into public.meetup_interests (meetup_id, user_id) values
  ('a7400000-0000-0000-0000-000000000001', 'b7000002-0000-0000-0000-000000000002'),
  ('a7400000-0000-0000-0000-000000000001', 'a7000001-0000-0000-0000-000000000001');

insert into public.meetup_invites (meetup_id, invitee_id, inviter_id) values
  ('a7400000-0000-0000-0000-000000000002', 'a7000001-0000-0000-0000-000000000001', 'b7000002-0000-0000-0000-000000000002');

select tests.login_anon();

select throws_ok(
  $$select count(*) from public.notifications$$,
  '42501',
  null,
  'a logged-out caller reads no notifications'
);

select throws_ok(
  $$select public.mark_notifications_seen()$$,
  '42501',
  null,
  'a logged-out caller cannot mark notifications seen'
);

select throws_ok(
  $$select public.has_new_notifications()$$,
  '42501',
  null,
  'a logged-out caller cannot ask for new notifications'
);

select tests.login_as('f7000006-0000-0000-0000-000000000006');

select is(
  (select count(*) from public.notifications),
  0::bigint,
  'a stranger sees no notifications'
);

select is(public.has_new_notifications(), false, 'a stranger has nothing new');

select tests.login_as('b7000002-0000-0000-0000-000000000002');

select is(
  (select count(*) from public.notifications where recipient_id = 'a7000001-0000-0000-0000-000000000001'),
  0::bigint,
  'a friend does not see the owner''s notifications'
);

select tests.login_as('a7000001-0000-0000-0000-000000000001');

select is(
  (select count(*) from public.notifications),
  9::bigint,
  'the owner sees one notification per cause, none from themselves or from someone who blocked them first'
);

select is(
  (select array_agg(kind order by kind) from (select distinct kind from public.notifications) k),
  array['friend_accepted', 'friend_request', 'meetup_interest', 'meetup_invite', 'post_comment', 'post_reaction'],
  'all six kinds are made'
);

select is(
  (select count(*) from public.notifications where actor_id in ('a7000001-0000-0000-0000-000000000001', 'e7000005-0000-0000-0000-000000000005')),
  0::bigint,
  'no self-notification and none from a person who blocked before'
);

select is(
  (select count(*) from public.notifications where kind = 'post_reaction'),
  1::bigint,
  'two emojis on one post make one notification'
);

select is(public.has_new_notifications(), true, 'something is new before the list is opened');

select lives_ok($$select public.mark_notifications_seen()$$, 'the owner marks the list seen');

select is(public.has_new_notifications(), false, 'nothing is new after it');

select throws_ok(
  $$insert into public.notifications (recipient_id, actor_id, kind, post_id) values ('a7000001-0000-0000-0000-000000000001', 'b7000002-0000-0000-0000-000000000002', 'post_reaction', 'b7100000-0000-0000-0000-000000000002')$$,
  '42501',
  null,
  'a client cannot insert a notification'
);

select throws_ok(
  $$update public.notifications set created_at = now()$$,
  '42501',
  null,
  'a client cannot change a notification'
);

select throws_ok(
  $$delete from public.notifications$$,
  '42501',
  null,
  'a client cannot delete a notification'
);

select throws_ok(
  $$insert into public.notification_seen (user_id, seen_until) values ('a7000001-0000-0000-0000-000000000001', now() + interval '1 year')$$,
  '42501',
  null,
  'a client cannot write the seen time directly'
);

select tests.logout();

insert into public.post_comments (id, post_id, author_id, body) values
  ('a7300000-0000-0000-0000-000000000006', 'b7100000-0000-0000-0000-000000000002', 'a7000001-0000-0000-0000-000000000001', 'x');

update public.notifications set created_at = now() + interval '1 second'
where recipient_id = 'a7000001-0000-0000-0000-000000000001' and kind = 'friend_request' and actor_id = 'b7000002-0000-0000-0000-000000000002';

select tests.login_as('a7000001-0000-0000-0000-000000000001');

select is(public.has_new_notifications(), true, 'a later notification brings the dot back');

select tests.logout();

update public.friendships set status = 'blocked', blocked_by = 'a7000001-0000-0000-0000-000000000001'
where id = 'a7200000-0000-0000-0000-000000000003';

update public.friendships set status = 'blocked', blocked_by = 'c7000003-0000-0000-0000-000000000003'
where id = 'a7200000-0000-0000-0000-000000000002';

select is(
  (select count(*) from public.notifications where kind in ('friend_request', 'friend_accepted') and actor_id in ('c7000003-0000-0000-0000-000000000003', 'd7000004-0000-0000-0000-000000000004')),
  0::bigint,
  'a block removes the friend notifications of that pair'
);

select tests.login_as('a7000001-0000-0000-0000-000000000001');

select is(
  (select count(*) from public.notifications where actor_id in ('c7000003-0000-0000-0000-000000000003', 'd7000004-0000-0000-0000-000000000004')),
  0::bigint,
  'comments from someone the owner blocked, or who blocked the owner, are hidden afterwards'
);

select is(
  (select count(*) from public.notifications),
  5::bigint,
  'the rest of the list is still there'
);

select tests.logout();

select is(
  (select count(*) from public.notifications where kind = 'post_comment' and recipient_id = 'a7000001-0000-0000-0000-000000000001'),
  3::bigint,
  'the hidden comment rows are still stored, so an unblock brings them back'
);

delete from public.post_reactions
where user_id = 'b7000002-0000-0000-0000-000000000002' and emoji = '🔥';

select is(
  (select count(*) from public.notifications where kind = 'post_reaction'),
  1::bigint,
  'removing one of two reactions keeps the notification'
);

delete from public.post_reactions where user_id = 'b7000002-0000-0000-0000-000000000002';

select tests.login_as('a7000001-0000-0000-0000-000000000001');

select is(
  (select count(*) from public.notifications where kind = 'post_reaction'),
  0::bigint,
  'removing the last reaction takes the row out of the list'
);

select is(
  jsonb_path_exists(public.export_my_data(), '$.notifications[*] ? (@.kind == "post_reaction")'),
  false,
  'and out of the recipient''s export'
);

select tests.logout();

update public.notifications set created_at = now() - interval '1 hour' where kind = 'post_reaction';
update public.notifications set created_at = now() - interval '2 hours' where kind <> 'post_reaction';
update public.notification_seen set seen_until = now() - interval '1 minute';

insert into public.post_reactions (post_id, user_id, emoji) values
  ('a7100000-0000-0000-0000-000000000001', 'b7000002-0000-0000-0000-000000000002', '🔥');
delete from public.post_reactions where user_id = 'b7000002-0000-0000-0000-000000000002';
insert into public.post_reactions (post_id, user_id, emoji) values
  ('a7100000-0000-0000-0000-000000000001', 'b7000002-0000-0000-0000-000000000002', '🔥'),
  ('a7100000-0000-0000-0000-000000000001', 'b7000002-0000-0000-0000-000000000002', '👍');

select is(
  (select count(*) from public.notifications where kind = 'post_reaction'),
  1::bigint,
  'add, remove, add leaves one notification'
);

select tests.login_as('a7000001-0000-0000-0000-000000000001');

select is(
  (select created_at from public.notifications where kind = 'post_reaction'),
  now() - interval '1 hour',
  'the row is back in the list with its first time'
);

select is(public.has_new_notifications(), false, 'add, remove, add does not bring the dot back');

select tests.logout();

delete from public.post_comments where id = 'a7300000-0000-0000-0000-000000000001';

select is(
  (select count(*) from public.notifications where kind = 'post_comment' and actor_id = 'b7000002-0000-0000-0000-000000000002'),
  0::bigint,
  'a deleted comment takes its notification with it'
);

delete from public.meetup_interests where user_id = 'b7000002-0000-0000-0000-000000000002';

select tests.login_as('a7000001-0000-0000-0000-000000000001');

select is(
  (select count(*) from public.notifications where kind = 'meetup_interest'),
  0::bigint,
  'a withdrawn interest leaves the list'
);

select tests.logout();

delete from public.meetups where id = 'a7400000-0000-0000-0000-000000000002';

select is(
  (select count(*) from public.notifications where kind = 'meetup_invite'),
  0::bigint,
  'a deleted häng takes the invite notification with it'
);

delete from public.friendships where id = 'a7200000-0000-0000-0000-000000000001';

select is(
  (select count(*) from public.notifications where kind = 'friend_request'),
  0::bigint,
  'a withdrawn request takes its notification with it'
);

delete from public.posts where id = 'a7100000-0000-0000-0000-000000000001';

select is(
  (select count(*) from public.notifications where post_id = 'a7100000-0000-0000-0000-000000000001'),
  0::bigint,
  'a deleted post takes its comment and reaction notifications with it'
);

insert into public.meetup_interests (meetup_id, user_id) values
  ('a7400000-0000-0000-0000-000000000001', 'f7000006-0000-0000-0000-000000000006');

update public.notifications
set created_at = now() - interval '31 days', expires_at = now() - interval '1 day'
where actor_id = 'f7000006-0000-0000-0000-000000000006';

select is(
  (select count(*) from public.notifications where actor_id = 'f7000006-0000-0000-0000-000000000006'),
  1::bigint,
  'the interest made a notification that is now past its 30 days'
);

select tests.login_as('a7000001-0000-0000-0000-000000000001');

select is(
  (select count(*) from public.notifications),
  0::bigint,
  'a notification older than 30 days is not readable'
);

select tests.logout();

select lives_ok($$select public.purge_expired_map_data()$$, 'the existing cleanup job runs');

select results_eq(
  'select count(*) filter (where expires_at <= now()), count(*) filter (where expires_at > now()) from public.notifications',
  'values (0::bigint, 2::bigint)',
  'the cleanup job deletes notifications older than 30 days and leaves the newer ones'
);

alter table public.notifications add constraint nothing_fits check (false) not valid;

select lives_ok(
  $$insert into public.post_comments (id, post_id, author_id, body) values
    ('a7300000-0000-0000-0000-000000000007', 'b7100000-0000-0000-0000-000000000002', 'c7000003-0000-0000-0000-000000000003', 'x')$$,
  'a notification that cannot be saved does not stop the comment'
);

select is(
  (select count(*) from public.post_comments where id = 'a7300000-0000-0000-0000-000000000007'),
  1::bigint,
  'and the comment is there'
);

alter table public.notifications drop constraint nothing_fits;

insert into public.post_comments (post_id, author_id, body) values
  ('b7100000-0000-0000-0000-000000000002', 'c7000003-0000-0000-0000-000000000003', 'x');
insert into public.meetup_interests (meetup_id, user_id) values
  ('a7400000-0000-0000-0000-000000000001', 'b7000002-0000-0000-0000-000000000002');

delete from auth.users where id = 'b7000002-0000-0000-0000-000000000002';

select is(
  (select count(*) from public.notifications
   where recipient_id = 'b7000002-0000-0000-0000-000000000002' or actor_id = 'b7000002-0000-0000-0000-000000000002'),
  0::bigint,
  'deleting an account removes its notifications, as recipient and as actor'
);

select * from finish();

rollback;
