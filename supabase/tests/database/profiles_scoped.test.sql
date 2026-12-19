begin;

select plan(24);

select tests.create_user('d1000001-0000-0000-0000-000000000001', 'test_ps_owner', 'PsOwner', 16);
select tests.create_user('d2000002-0000-0000-0000-000000000002', 'test_ps_peer', 'PsPeer', 16);
select tests.create_user('d3000003-0000-0000-0000-000000000003', 'test_ps_adult', 'PsAdult', 30);
select tests.create_user('d4000004-0000-0000-0000-000000000004', 'test_ps_oldfriend', 'PsOldFriend', 30);
select tests.create_user('d5000005-0000-0000-0000-000000000005', 'test_ps_chatmate', 'PsChatMate', 30);
select tests.create_user('d6000006-0000-0000-0000-000000000006', 'test_ps_blocker', 'PsBlocker', 16);
select tests.create_user('d7000007-0000-0000-0000-000000000007', 'test_ps_admin', 'PsAdmin', 30);
select tests.create_user('d8000008-0000-0000-0000-000000000008', 'test_ps_friend', 'PsFriend', 16);
select tests.create_user('d9000009-0000-0000-0000-000000000009', 'test_ps_commenter', 'PsCommenter', 16);
select tests.create_user('da00000a-0000-0000-0000-00000000000a', 'test_ps_photo', 'PsPhotographer', 16);
select tests.create_user('db00000b-0000-0000-0000-00000000000b', 'test_ps_adultcom', 'PsAdultCommenter', 30);
select tests.create_user('dc00000c-0000-0000-0000-00000000000c', 'test_ps_asker', 'PsAsker', 16);
select tests.create_user('dd00000d-0000-0000-0000-00000000000d', 'test_ps_reactor', 'PsReactor', 16);
select tests.create_user('de00000e-0000-0000-0000-00000000000e', 'test_ps_leaver', 'PsLeaver', 16);

insert into public.admins (user_id) values ('d7000007-0000-0000-0000-000000000007');

insert into public.friendships (requester_id, addressee_id, status) values
  ('d1000001-0000-0000-0000-000000000001', 'd4000004-0000-0000-0000-000000000004', 'accepted'),
  ('d1000001-0000-0000-0000-000000000001', 'd8000008-0000-0000-0000-000000000008', 'accepted'),
  ('d8000008-0000-0000-0000-000000000008', 'd9000009-0000-0000-0000-000000000009', 'accepted'),
  ('d8000008-0000-0000-0000-000000000008', 'da00000a-0000-0000-0000-00000000000a', 'accepted'),
  ('d8000008-0000-0000-0000-000000000008', 'db00000b-0000-0000-0000-00000000000b', 'accepted'),
  ('dc00000c-0000-0000-0000-00000000000c', 'd1000001-0000-0000-0000-000000000001', 'pending');
insert into public.friendships (requester_id, addressee_id, status, blocked_by) values
  ('d6000006-0000-0000-0000-000000000006', 'd1000001-0000-0000-0000-000000000001', 'blocked', 'd6000006-0000-0000-0000-000000000006');

insert into public.conversations (id, is_group) values ('f0000000-0000-0000-0000-0000000000d1', true);
insert into public.conversation_members (conversation_id, user_id, role) values
  ('f0000000-0000-0000-0000-0000000000d1', 'd1000001-0000-0000-0000-000000000001', 'admin'),
  ('f0000000-0000-0000-0000-0000000000d1', 'd5000005-0000-0000-0000-000000000005', 'member');

insert into public.messages (conversation_id, sender_id, body) values
  ('f0000000-0000-0000-0000-0000000000d1', 'de00000e-0000-0000-0000-00000000000e', 'Hej då');

insert into public.posts (id, author_id, body) values
  ('d10000b1-0000-0000-0000-000000000001', 'd1000001-0000-0000-0000-000000000001', 'Min lack'),
  ('d80000b1-0000-0000-0000-000000000001', 'd8000008-0000-0000-0000-000000000008', 'Ny lack');
insert into public.post_reactions (post_id, user_id, emoji) values
  ('d10000b1-0000-0000-0000-000000000001', 'dd00000d-0000-0000-0000-00000000000d', '🔥');
insert into public.post_comments (post_id, author_id, body) values
  ('d80000b1-0000-0000-0000-000000000001', 'd9000009-0000-0000-0000-000000000009', 'Snyggt'),
  ('d80000b1-0000-0000-0000-000000000001', 'db00000b-0000-0000-0000-00000000000b', 'Fint');

insert into public.spots (id, creator_id, kind, name, lat, lng) values
  ('d80000a1-0000-0000-0000-000000000001', 'd8000008-0000-0000-0000-000000000008', 'ragg', 'Torget', 59.3, 18.1);
insert into public.spot_photos (spot_id, author_id, path) values
  ('d80000a1-0000-0000-0000-000000000001', 'da00000a-0000-0000-0000-00000000000a',
   'd80000a1-0000-0000-0000-000000000001/da00000a-0000-0000-0000-00000000000a-1.jpg');

select tests.login_anon();
select throws_ok($$select count(*) from public.profiles$$, '42501', null, 'logged out cannot read profiles');
select throws_ok($$select count(*) from public.polare_lookups$$, '42501', null, 'logged out cannot read lookups');

select tests.login_as('d1000001-0000-0000-0000-000000000001');
select is((select count(*)::int from public.profiles where id = 'd1000001-0000-0000-0000-000000000001'), 1, 'the owner reads their own profile');
select is((select count(*)::int from public.profiles where id = 'd2000002-0000-0000-0000-000000000002'), 0, 'a stranger in the same age group is hidden');
select is((select count(*)::int from public.profiles where id = 'd3000003-0000-0000-0000-000000000003'), 0, 'a stranger in the other age group is hidden');
select is((select count(*)::int from public.profiles where id = 'd4000004-0000-0000-0000-000000000004'), 1, 'an old friend in the other age group stays readable');
select is((select count(*)::int from public.profiles where id = 'd5000005-0000-0000-0000-000000000005'), 1, 'a chat mate in the other age group stays readable');
select is((select count(*)::int from public.profiles where id = 'd6000006-0000-0000-0000-000000000006'), 0, 'someone who blocked you is hidden');
select is((select count(*)::int from public.profiles where id = 'dc00000c-0000-0000-0000-00000000000c'), 1, 'someone who sent you a request is readable');
select is((select count(*)::int from public.profiles where id = 'd9000009-0000-0000-0000-000000000009'), 1, 'a commenter on a polare''s post is readable');
select is((select count(*)::int from public.profiles where id = 'db00000b-0000-0000-0000-00000000000b'), 0, 'a commenter in the other age group stays hidden');
select is((select count(*)::int from public.profiles where id = 'dd00000d-0000-0000-0000-00000000000d'), 1, 'someone who reacted to your post stays readable after leaving your polare');
select is((select count(*)::int from public.profiles where id = 'de00000e-0000-0000-0000-00000000000e'), 1, 'someone who left your group chat stays readable beside their messages');
select throws_ok($$select count(*) from public.polare_lookups$$, '42501', null, 'a signed-in user cannot read lookups');
select throws_ok($$select public.purge_polare_lookups()$$, '42501', null, 'a signed-in user cannot run the lookup cleanup');
select is((select count(*)::int from public.profiles where id = 'da00000a-0000-0000-0000-00000000000a'), 1, 'a photo author on a polare''s spot is readable');

select is((select count(*)::int from public.find_polare('test_ps_peer')), 1, 'the exact username finds a stranger in the same age group');
select is((select count(*)::int from public.profiles where id = 'd2000002-0000-0000-0000-000000000002'), 1, 'a stranger found by exact username is readable');

select tests.logout();
update public.polare_lookups set expires_at = now() - interval '1 second'
  where found_id = 'd2000002-0000-0000-0000-000000000002';
select tests.login_as('d1000001-0000-0000-0000-000000000001');
select is((select count(*)::int from public.profiles where id = 'd2000002-0000-0000-0000-000000000002'), 0, 'the found stranger is hidden again after 24 hours');

select tests.login_as('d6000006-0000-0000-0000-000000000006');
select is((select count(*)::int from public.profiles where id = 'd1000001-0000-0000-0000-000000000001'), 1, 'the blocker still sees who they blocked');

select tests.login_as('d3000003-0000-0000-0000-000000000003');
select is((select count(*)::int from public.profiles where id = 'd1000001-0000-0000-0000-000000000001'), 0, 'an adult stranger cannot read a minor profile');

select tests.login_as('d2000002-0000-0000-0000-000000000002');
select is((select count(*)::int from public.profiles where id <> 'd2000002-0000-0000-0000-000000000002'), 0, 'a stranger in the same age group lists no one');

select tests.login_as('d4000004-0000-0000-0000-000000000004');
select is((select count(*)::int from public.profiles where id = 'd1000001-0000-0000-0000-000000000001'), 1, 'a friend reads the profile');

select tests.login_as('d7000007-0000-0000-0000-000000000007');
select is((select count(*)::int from public.profiles where id = 'd1000001-0000-0000-0000-000000000001'), 1, 'an admin reads any profile');

select * from finish();
rollback;
