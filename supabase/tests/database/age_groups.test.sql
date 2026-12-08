begin;

select plan(29);

select tests.create_user('e1000001-0000-0000-0000-000000000001', 'test-grp-teen', 'GrpTeen');
select tests.create_user('e2000002-0000-0000-0000-000000000002', 'test-grp-mate', 'GrpMate');
select tests.create_user('e3000003-0000-0000-0000-000000000003', 'test-grp-adult', 'GrpAdult');
select tests.create_user('e4000004-0000-0000-0000-000000000004', 'test-grp-noage', 'GrpNoAge');
select tests.create_user('e5000005-0000-0000-0000-000000000005', 'test-grp-18', 'Grp18');
select tests.create_user('e6000006-0000-0000-0000-000000000006', 'test-grp-19', 'Grp19');
select tests.create_user('e8000008-0000-0000-0000-000000000008', 'test-grp-pal', 'GrpPal');
select tests.create_user('e9000009-0000-0000-0000-000000000009', 'test-grp-teen2', 'GrpTeen2');
select tests.create_user('ea00000a-0000-0000-0000-00000000000a', 'test-grp-adult2', 'GrpAdult2');
select tests.create_user('eb00000b-0000-0000-0000-00000000000b', 'test-grp-teen3', 'GrpTeen3');
select tests.create_user('e7000007-0000-0000-0000-000000000007', 'test-grp-oldfriend', 'GrpOldFriend');

update public.user_ages set birth_year = extract(year from current_date)::smallint - 16 where user_id = 'e1000001-0000-0000-0000-000000000001';
update public.user_ages set birth_year = extract(year from current_date)::smallint - 17 where user_id = 'e2000002-0000-0000-0000-000000000002';
update public.user_ages set birth_year = extract(year from current_date)::smallint - 30 where user_id = 'e3000003-0000-0000-0000-000000000003';
delete from public.user_ages where user_id = 'e4000004-0000-0000-0000-000000000004';
update public.user_ages set birth_year = extract(year from current_date)::smallint - 18 where user_id = 'e5000005-0000-0000-0000-000000000005';
update public.user_ages set birth_year = extract(year from current_date)::smallint - 19 where user_id = 'e6000006-0000-0000-0000-000000000006';
update public.user_ages set birth_year = extract(year from current_date)::smallint - 15 where user_id = 'e8000008-0000-0000-0000-000000000008';
update public.user_ages set birth_year = extract(year from current_date)::smallint - 16 where user_id in ('e9000009-0000-0000-0000-000000000009', 'eb00000b-0000-0000-0000-00000000000b');
update public.user_ages set birth_year = extract(year from current_date)::smallint - 35 where user_id = 'ea00000a-0000-0000-0000-00000000000a';
update public.user_ages set birth_year = extract(year from current_date)::smallint - 40 where user_id = 'e7000007-0000-0000-0000-000000000007';

insert into public.friendships (requester_id, addressee_id, status) values
  ('e1000001-0000-0000-0000-000000000001', 'e7000007-0000-0000-0000-000000000007', 'accepted'),
  ('e1000001-0000-0000-0000-000000000001', 'e2000002-0000-0000-0000-000000000002', 'accepted'),
  ('e3000003-0000-0000-0000-000000000003', 'e2000002-0000-0000-0000-000000000002', 'pending'),
  ('e1000001-0000-0000-0000-000000000001', 'e9000009-0000-0000-0000-000000000009', 'accepted'),
  ('e2000002-0000-0000-0000-000000000002', 'ea00000a-0000-0000-0000-00000000000a', 'accepted'),
  ('e2000002-0000-0000-0000-000000000002', 'eb00000b-0000-0000-0000-00000000000b', 'accepted'),
  ('e3000003-0000-0000-0000-000000000003', 'ea00000a-0000-0000-0000-00000000000a', 'accepted');

insert into public.conversations (id, is_group) values
  ('f0000000-0000-0000-0000-0000000000a1', true),
  ('f0000000-0000-0000-0000-0000000000a2', true);
insert into public.conversation_members (conversation_id, user_id, role) values
  ('f0000000-0000-0000-0000-0000000000a1', 'e1000001-0000-0000-0000-000000000001', 'admin'),
  ('f0000000-0000-0000-0000-0000000000a1', 'e7000007-0000-0000-0000-000000000007', 'member'),
  ('f0000000-0000-0000-0000-0000000000a2', 'e1000001-0000-0000-0000-000000000001', 'admin'),
  ('f0000000-0000-0000-0000-0000000000a2', 'e2000002-0000-0000-0000-000000000002', 'member');

insert into public.meetups (id, creator_id, title, lat, lng, starts_at) values
  ('f0000000-0000-0000-0000-0000000000b1', 'e1000001-0000-0000-0000-000000000001', 'Grupp träff', 57.7, 11.9, now());
insert into public.meetup_checkins (meetup_id, user_id) values
  ('f0000000-0000-0000-0000-0000000000b1', 'e1000001-0000-0000-0000-000000000001'),
  ('f0000000-0000-0000-0000-0000000000b1', 'ea00000a-0000-0000-0000-00000000000a'),
  ('f0000000-0000-0000-0000-0000000000b1', 'eb00000b-0000-0000-0000-00000000000b');

insert into public.friend_codes (user_id, code, expires_at) values
  ('e3000003-0000-0000-0000-000000000003', 'AAAAAA', now() + interval '1 day'),
  ('e8000008-0000-0000-0000-000000000008', 'BBBBBB', now() + interval '1 day');

insert into public.conversations (id, is_group) values ('f0000000-0000-0000-0000-0000000000c1', false);
insert into public.conversation_members (conversation_id, user_id) values
  ('f0000000-0000-0000-0000-0000000000c1', 'e1000001-0000-0000-0000-000000000001'),
  ('f0000000-0000-0000-0000-0000000000c1', 'e2000002-0000-0000-0000-000000000002');

insert into public.nearby_presence (user_id, lat, lng, seen_at) values
  ('e8000008-0000-0000-0000-000000000008', 59.38670, 16.93850, now()),
  ('e3000003-0000-0000-0000-000000000003', 59.38668, 16.93855, now()),
  ('e4000004-0000-0000-0000-000000000004', 59.38666, 16.93852, now());

select tests.login_anon();
select throws_ok($$select public.same_age_group('e1000001-0000-0000-0000-000000000001')$$, '42501', null, 'logged out cannot call the group check');
select throws_ok($$select * from public.scan_nearby(59.38665, 16.93850)$$, '42501', null, 'logged out cannot scan nearby');

select tests.login_as('e1000001-0000-0000-0000-000000000001');

select ok(public.same_age_group('e2000002-0000-0000-0000-000000000002'), '16 and 17 are the same group');
select ok(not public.same_age_group('e3000003-0000-0000-0000-000000000003'), '16 and 30 are different groups');
select ok(public.same_age_group('e5000005-0000-0000-0000-000000000005'), 'a user who is 18 this year is in the younger group');
select ok(not public.same_age_group('e6000006-0000-0000-0000-000000000006'), 'a user who is 19 this year is in the adult group');
select ok(not public.same_age_group('e4000004-0000-0000-0000-000000000004'), 'a user with no age is in no group');

select is(
  (select array_agg(username order by username) from public.scan_nearby(59.38665, 16.93850)),
  array['test-grp-pal'],
  'scan_nearby shows only the same group and never a user with no age'
);

select throws_ok(
  $$select public.send_friend_request('e3000003-0000-0000-0000-000000000003')$$,
  'P0001', 'Det gick inte att kontakta den här personen.', 'a request across groups is refused'
);
select is(
  (select outcome from public.redeem_friend_code('AAAAAA')),
  'invalid',
  'a friend code across groups looks like an invalid code'
);
reset role;
select is(
  (select count(*)::int from public.friend_code_attempts where user_id = 'e1000001-0000-0000-0000-000000000001'),
  1,
  'the cross-group attempt still counts toward the rate limit'
);
select tests.login_as('e1000001-0000-0000-0000-000000000001');
select throws_ok(
  $$select public.create_conversation(array['e3000003-0000-0000-0000-000000000003']::uuid[])$$,
  'P0001', null, 'a conversation with a cross-group stranger is refused (not friends)'
);
select lives_ok(
  $$select public.send_friend_request('e8000008-0000-0000-0000-000000000008')$$,
  'a request inside the group goes through'
);
select is(
  (select outcome from public.redeem_friend_code('BBBBBB')),
  'already_sent',
  'a friend code inside the group is handled as before'
);
select is(
  (select count(*)::int from public.friendships where requester_id = 'e1000001-0000-0000-0000-000000000001' and addressee_id = 'e3000003-0000-0000-0000-000000000003'),
  0,
  'no request row was made across groups'
);
select throws_ok(
  $$select public.create_conversation(array['e7000007-0000-0000-0000-000000000007']::uuid[])$$,
  'P0001', 'Det gick inte att kontakta den här personen.', 'a new conversation with an old cross-group friend is refused'
);
select is(
  public.create_conversation(array['e2000002-0000-0000-0000-000000000002']::uuid[]),
  'f0000000-0000-0000-0000-0000000000c1'::uuid,
  'an existing conversation is still returned'
);
select is(
  (select count(*)::int from public.friendships where requester_id = 'e1000001-0000-0000-0000-000000000001' and addressee_id = 'e7000007-0000-0000-0000-000000000007' and status = 'accepted'),
  1,
  'the old cross-group friendship stays'
);

select is(
  (select array_agg(username order by username) from public.suggested_friends_mutual()),
  array['test-grp-teen3'],
  'mutual-friend suggestions leave out the other group'
);
select is(
  (select array_agg(username order by username) from public.suggested_friends_from_meetups()),
  array['test-grp-teen3'],
  'meetup suggestions leave out the other group'
);
select throws_ok(
  $$select public.add_conversation_members('f0000000-0000-0000-0000-0000000000a2', array['e7000007-0000-0000-0000-000000000007']::uuid[])$$,
  'P0001', 'Det gick inte att kontakta den här personen.', 'adding a cross-group friend to a group is refused'
);
select throws_ok(
  $$select public.add_conversation_members('f0000000-0000-0000-0000-0000000000a1', array['e9000009-0000-0000-0000-000000000009']::uuid[])$$,
  'P0001', 'Det gick inte att kontakta den här personen.', 'an old mixed group cannot gain a member who is not in every members group'
);
select is(
  public.add_conversation_members('f0000000-0000-0000-0000-0000000000a2', array['e9000009-0000-0000-0000-000000000009']::uuid[]),
  1,
  'adding a same-group friend to a group works'
);

select tests.login_as('e2000002-0000-0000-0000-000000000002');
select throws_ok(
  $$select public.respond_to_friend_request((select id from public.friendships where requester_id = 'e3000003-0000-0000-0000-000000000003'), true)$$,
  'P0001', 'Det gick inte att kontakta den här personen.', 'accepting a pending cross-group request is refused'
);

select lives_ok(
  $$select public.respond_to_friend_request((select id from public.friendships where requester_id = 'e3000003-0000-0000-0000-000000000003' and addressee_id = 'e2000002-0000-0000-0000-000000000002'), false)$$,
  'declining a cross-group request still works'
);

select tests.login_as('e3000003-0000-0000-0000-000000000003');
select lives_ok(
  $$select public.create_conversation(array['ea00000a-0000-0000-0000-00000000000a']::uuid[])$$,
  'an adult can start a conversation with an adult friend'
);

select tests.login_as('e4000004-0000-0000-0000-000000000004');
select throws_ok(
  $$select public.send_friend_request('e3000003-0000-0000-0000-000000000003')$$,
  'P0001', 'Det gick inte att kontakta den här personen.', 'a user with no age cannot send a request'
);
select is(
  (select outcome from public.redeem_friend_code('AAAAAA')),
  'invalid',
  'a user with no age cannot use a friend code'
);
select is(
  (select count(*)::int from public.scan_nearby(59.38665, 16.93850)),
  0,
  'a user with no age sees nobody nearby'
);

select * from finish();
rollback;
