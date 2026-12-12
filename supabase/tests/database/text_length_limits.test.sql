begin;

select plan(39);

select tests.create_user('d1000001-0000-0000-0000-000000000001', 'test_len_owner', 'LenOwner');
select tests.create_user('d1000002-0000-0000-0000-000000000001', 'test_len_stranger', 'LenStranger');

insert into public.conversations (id, is_group) values
  ('d10000c1-0000-0000-0000-000000000001', true);
insert into public.conversation_members (conversation_id, user_id) values
  ('d10000c1-0000-0000-0000-000000000001', 'd1000001-0000-0000-0000-000000000001');

select lives_ok(
  $$update public.profiles set display_name = repeat('a', 40) where id = 'd1000001-0000-0000-0000-000000000001'$$,
  'display_name of 40 characters passes'
);
select throws_ok(
  $$update public.profiles set display_name = repeat('a', 41) where id = 'd1000001-0000-0000-0000-000000000001'$$,
  '23514', null, 'display_name of 41 characters is rejected'
);
select throws_ok(
  $$update public.profiles set display_name = '   ' where id = 'd1000001-0000-0000-0000-000000000001'$$,
  '23514', null, 'a whitespace-only display_name is rejected'
);
select lives_ok(
  $$update public.profiles set username = repeat('u', 20) where id = 'd1000001-0000-0000-0000-000000000001'$$,
  'username of 20 characters passes'
);
select throws_ok(
  $$update public.profiles set username = repeat('u', 21) where id = 'd1000001-0000-0000-0000-000000000001'$$,
  '23514', null, 'username of 21 characters is rejected'
);
select throws_ok(
  $$update public.profiles set username = 'ab' where id = 'd1000001-0000-0000-0000-000000000001'$$,
  '23514', null, 'username of 2 characters is rejected'
);
select lives_ok(
  $$update public.profiles set username = 'a.b_1' where id = 'd1000001-0000-0000-0000-000000000001'$$,
  'a username of lowercase letters, digits, dot and underscore passes'
);
select throws_ok(
  $$update public.profiles set username = 'a-b' where id = 'd1000001-0000-0000-0000-000000000001'$$,
  '23514', null, 'a username with a hyphen is rejected'
);
select throws_ok(
  $$update public.profiles set username = 'Abc' where id = 'd1000001-0000-0000-0000-000000000001'$$,
  '23514', null, 'a username with an uppercase letter is rejected'
);
select throws_ok(
  $$update public.profiles set username = 'a b c' where id = 'd1000001-0000-0000-0000-000000000001'$$,
  '23514', null, 'a username with a space is rejected'
);
select throws_ok(
  $$select tests.create_user('d1000003-0000-0000-0000-000000000001', 'bad-name', 'BadName')$$,
  '23514', null, 'signing up with a hyphen in the username is rejected'
);

select lives_ok(
  $$insert into public.posts (author_id, body) values ('d1000001-0000-0000-0000-000000000001', repeat('p', 500))$$,
  'post body of 500 characters passes'
);
select throws_ok(
  $$insert into public.posts (author_id, body) values ('d1000001-0000-0000-0000-000000000001', repeat('p', 501))$$,
  '23514', null, 'post body of 501 characters is rejected'
);
select throws_ok(
  $$insert into public.posts (author_id, body) values ('d1000001-0000-0000-0000-000000000001', '  ')$$,
  '23514', null, 'a whitespace-only post body is rejected'
);
select lives_ok(
  $$insert into public.posts (author_id, body) values ('d1000001-0000-0000-0000-000000000001', null)$$,
  'a post without a body passes'
);

select lives_ok(
  $$insert into public.messages (conversation_id, sender_id, body)
    values ('d10000c1-0000-0000-0000-000000000001', 'd1000001-0000-0000-0000-000000000001', repeat('m', 2000))$$,
  'message body of 2000 characters passes'
);
select throws_ok(
  $$insert into public.messages (conversation_id, sender_id, body)
    values ('d10000c1-0000-0000-0000-000000000001', 'd1000001-0000-0000-0000-000000000001', repeat('m', 2001))$$,
  '23514', null, 'message body of 2001 characters is rejected'
);

select lives_ok(
  $$insert into public.cars (owner_id, make, model, nickname)
    values ('d1000001-0000-0000-0000-000000000001', repeat('a', 40), repeat('b', 40), repeat('c', 40))$$,
  'car make, model and nickname of 40 characters pass'
);
select throws_ok(
  $$insert into public.cars (owner_id, make, model) values ('d1000001-0000-0000-0000-000000000001', repeat('a', 41), 'x')$$,
  '23514', null, 'car make of 41 characters is rejected'
);
select throws_ok(
  $$insert into public.cars (owner_id, make, model) values ('d1000001-0000-0000-0000-000000000001', 'x', repeat('b', 41))$$,
  '23514', null, 'car model of 41 characters is rejected'
);
select throws_ok(
  $$insert into public.cars (owner_id, make, model, nickname) values ('d1000001-0000-0000-0000-000000000001', 'x', 'y', repeat('c', 41))$$,
  '23514', null, 'car nickname of 41 characters is rejected'
);
select throws_ok(
  $$insert into public.cars (owner_id, make, model) values ('d1000001-0000-0000-0000-000000000001', ' ', 'y')$$,
  '23514', null, 'a whitespace-only car make is rejected'
);
select throws_ok(
  $$insert into public.cars (owner_id, make, model) values ('d1000001-0000-0000-0000-000000000001', 'x', ' ')$$,
  '23514', null, 'a whitespace-only car model is rejected'
);
select throws_ok(
  $$insert into public.cars (owner_id, make, model, nickname) values ('d1000001-0000-0000-0000-000000000001', 'x', 'y', ' ')$$,
  '23514', null, 'a whitespace-only car nickname is rejected'
);

select lives_ok(
  $$update public.conversations set name = repeat('g', 40) where id = 'd10000c1-0000-0000-0000-000000000001'$$,
  'conversation name of 40 characters passes'
);
select throws_ok(
  $$update public.conversations set name = repeat('g', 41) where id = 'd10000c1-0000-0000-0000-000000000001'$$,
  '23514', null, 'conversation name of 41 characters is rejected'
);
select throws_ok(
  $$update public.conversations set name = ' ' where id = 'd10000c1-0000-0000-0000-000000000001'$$,
  '23514', null, 'a whitespace-only conversation name is rejected'
);

select lives_ok(
  $$insert into public.analytics_events (event_name) values (repeat('e', 64))$$,
  'event_name of 64 characters passes'
);
select throws_ok(
  $$insert into public.analytics_events (event_name) values (repeat('e', 65))$$,
  '23514', null, 'event_name of 65 characters is rejected'
);
select throws_ok(
  $$insert into public.analytics_events (event_name) values ('')$$,
  '23514', null, 'an empty event_name is rejected'
);

select tests.login_as('d1000001-0000-0000-0000-000000000001');

select lives_ok(
  $$select public.update_my_profile(repeat('n', 40), 'bio')$$,
  'the owner saves a 40 character display name through update_my_profile'
);
select throws_ok(
  $$select public.update_my_profile(repeat('n', 41), 'bio')$$,
  '23514', null, 'the owner is stopped from saving a 41 character display name'
);
select throws_ok(
  $$insert into public.posts (author_id, body) values ('d1000001-0000-0000-0000-000000000001', repeat('p', 501))$$,
  '23514', null, 'the owner is stopped from posting 501 characters'
);
select lives_ok(
  $$insert into public.posts (author_id, body) values ('d1000001-0000-0000-0000-000000000001', repeat('p', 500))$$,
  'the owner can post 500 characters'
);
select throws_ok(
  $$insert into public.messages (conversation_id, sender_id, body)
    values ('d10000c1-0000-0000-0000-000000000001', 'd1000001-0000-0000-0000-000000000001', repeat('m', 2001))$$,
  '23514', null, 'the owner is stopped from sending 2001 characters'
);

select tests.login_as('d1000002-0000-0000-0000-000000000001');

select throws_ok(
  $$insert into public.messages (conversation_id, sender_id, body)
    values ('d10000c1-0000-0000-0000-000000000001', 'd1000002-0000-0000-0000-000000000001', 'hej')$$,
  '42501', null, 'a stranger cannot write into the conversation'
);
select throws_ok(
  $$insert into public.posts (author_id, body) values ('d1000001-0000-0000-0000-000000000001', 'x')$$,
  '42501', null, 'a stranger cannot post as the owner'
);

select tests.login_anon();

select throws_ok(
  $$insert into public.posts (author_id, body) values ('d1000001-0000-0000-0000-000000000001', 'x')$$,
  '42501', null, 'logged out cannot post'
);
select throws_ok(
  $$insert into public.cars (owner_id, make, model) values ('d1000001-0000-0000-0000-000000000001', 'x', 'y')$$,
  '42501', null, 'logged out cannot add a car'
);

select * from finish();
rollback;
