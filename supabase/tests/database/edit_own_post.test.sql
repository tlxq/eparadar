begin;

select plan(10);

select tests.create_user('a7000000-0000-0000-0000-000000000071', 'test_edit_alice', 'Alice');
select tests.create_user('b7000000-0000-0000-0000-000000000072', 'test_edit_bob', 'Bob');
select tests.create_user('c7000000-0000-0000-0000-000000000073', 'test_edit_carol', 'Carol');

insert into public.friendships (requester_id, addressee_id, status) values
  ('a7000000-0000-0000-0000-000000000071', 'b7000000-0000-0000-0000-000000000072', 'accepted');

insert into public.posts (id, author_id, body, created_at) values
  ('a7000000-0000-0000-0000-0000000000b1', 'a7000000-0000-0000-0000-000000000071', 'Före',
   now() - interval '2 hours');

select tests.login_anon();

select throws_ok(
  $$update public.posts set body = 'Hack' where id = 'a7000000-0000-0000-0000-0000000000b1'$$,
  '42501', null, 'Logged out cannot edit a post'
);

select tests.login_as('c7000000-0000-0000-0000-000000000073');

update public.posts set body = 'Hack' where id = 'a7000000-0000-0000-0000-0000000000b1';

select tests.login_as('b7000000-0000-0000-0000-000000000072');

update public.posts set body = 'Hack' where id = 'a7000000-0000-0000-0000-0000000000b1';

select tests.logout();

select is(
  (select body from public.posts where id = 'a7000000-0000-0000-0000-0000000000b1'),
  'Före', 'A stranger and a friend change nothing'
);

select tests.login_as('a7000000-0000-0000-0000-000000000071');

select is(
  (select edited_at from public.posts where id = 'a7000000-0000-0000-0000-0000000000b1'),
  null, 'A new post is not marked as edited'
);

update public.posts set body = 'Efter' where id = 'a7000000-0000-0000-0000-0000000000b1';

select is(
  (select body from public.posts where id = 'a7000000-0000-0000-0000-0000000000b1'),
  'Efter', 'The owner changes the text'
);

select ok(
  (select edited_at > now() - interval '1 minute' from public.posts
    where id = 'a7000000-0000-0000-0000-0000000000b1'),
  'The edit is stamped'
);

select ok(
  (select created_at < now() - interval '1 hour' from public.posts
    where id = 'a7000000-0000-0000-0000-0000000000b1'),
  'The edit keeps the time of the post'
);

select throws_ok(
  $$update public.posts set created_at = now() where id = 'a7000000-0000-0000-0000-0000000000b1'$$,
  '42501', null, 'The owner cannot move created_at'
);

select throws_ok(
  $$update public.posts set author_id = 'b7000000-0000-0000-0000-000000000072' where id = 'a7000000-0000-0000-0000-0000000000b1'$$,
  '42501', null, 'The owner cannot hand the post to someone else'
);

update public.posts set edited_at = null where id = 'a7000000-0000-0000-0000-0000000000b1';

select isnt(
  (select edited_at from public.posts where id = 'a7000000-0000-0000-0000-0000000000b1'),
  null, 'The owner cannot clear the edited mark'
);

select tests.login_as('b7000000-0000-0000-0000-000000000072');

select is(
  (select body from public.posts where id = 'a7000000-0000-0000-0000-0000000000b1'),
  'Efter', 'A friend sees the edited text'
);

select * from finish();
rollback;
