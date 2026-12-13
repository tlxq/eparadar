begin;

select plan(21);

select tests.create_user('a2000000-0000-0000-0000-000000000001', 'test_cmt_alice', 'Alice');
select tests.create_user('b2000000-0000-0000-0000-000000000002', 'test_cmt_bob', 'Bob');
select tests.create_user('c2000000-0000-0000-0000-000000000003', 'test_cmt_carol', 'Carol');
select tests.create_user('d2000000-0000-0000-0000-000000000004', 'test_cmt_dave', 'Dave');

insert into public.friendships (requester_id, addressee_id, status) values
  ('a2000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000002', 'accepted'),
  ('a2000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000003', 'accepted');

insert into public.friendships (requester_id, addressee_id, status, blocked_by) values
  ('b2000000-0000-0000-0000-000000000002', 'c2000000-0000-0000-0000-000000000003', 'blocked', 'b2000000-0000-0000-0000-000000000002');

insert into public.posts (id, author_id, body) values
  ('f2000000-0000-0000-0000-000000000001', 'a2000000-0000-0000-0000-000000000001', 'Alices inlägg');

insert into public.post_comments (id, post_id, author_id, body) values
  ('e2000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000002', 'Bobs kommentar'),
  ('e2000000-0000-0000-0000-000000000002', 'f2000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000003', 'Carols kommentar');

select tests.login_anon();

select throws_ok(
  $$select count(*) from public.post_comments$$,
  '42501',
  null,
  'a logged-out caller reads no comments'
);

select throws_ok(
  $$insert into public.post_comments (post_id, author_id, body) values ('f2000000-0000-0000-0000-000000000001', 'a2000000-0000-0000-0000-000000000001', 'hej')$$,
  '42501',
  null,
  'a logged-out caller cannot comment'
);

select tests.login_as('d2000000-0000-0000-0000-000000000004');

select is(
  (select count(*) from public.post_comments),
  0::bigint,
  'a stranger sees no comments on a post they cannot see'
);

select throws_ok(
  $$insert into public.post_comments (post_id, author_id, body) values ('f2000000-0000-0000-0000-000000000001', 'd2000000-0000-0000-0000-000000000004', 'hej')$$,
  '42501',
  null,
  'a stranger cannot comment on a post they cannot see'
);

select tests.login_as('a2000000-0000-0000-0000-000000000001');

select is(
  (select count(*) from public.post_comments),
  2::bigint,
  'the post author sees every comment'
);

select lives_ok(
  $$insert into public.post_comments (id, post_id, author_id, body) values ('e2000000-0000-0000-0000-000000000003', 'f2000000-0000-0000-0000-000000000001', 'a2000000-0000-0000-0000-000000000001', 'Svar från Alice')$$,
  'the owner comments on their own post'
);

select throws_ok(
  $$insert into public.post_comments (post_id, author_id, body) values ('f2000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000002', 'falsk')$$,
  '42501',
  null,
  'nobody comments in someone else''s name'
);

select throws_ok(
  $$update public.post_comments set body = 'ändrad' where id = 'e2000000-0000-0000-0000-000000000003'$$,
  '42501',
  null,
  'a comment cannot be edited'
);

select tests.login_as('b2000000-0000-0000-0000-000000000002');

select is(
  (select count(*) from public.post_comments),
  2::bigint,
  'a friend sees the comments except from a person they blocked'
);

select is(
  (select count(*) from public.post_comments where author_id = 'c2000000-0000-0000-0000-000000000003'),
  0::bigint,
  'a blocked person''s comment is hidden from the blocker'
);

select lives_ok(
  $$insert into public.post_comments (id, post_id, author_id, body) values ('e2000000-0000-0000-0000-000000000004', 'f2000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000002', 'Bob igen')$$,
  'a friend comments on a post'
);

select throws_ok(
  $$insert into public.post_comments (post_id, author_id, body) values ('f2000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000002', '   ')$$,
  '23514',
  null,
  'an empty comment is refused'
);

select throws_ok(
  $$insert into public.post_comments (post_id, author_id, body) values ('f2000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000002', repeat('a', 501))$$,
  '23514',
  null,
  'a comment over 500 characters is refused'
);

select is(
  (select count(*) from public.post_comments where author_id = 'a2000000-0000-0000-0000-000000000001'),
  1::bigint,
  'a friend sees the post author''s comment'
);

delete from public.post_comments where id = 'e2000000-0000-0000-0000-000000000003';

select tests.login_as('c2000000-0000-0000-0000-000000000003');

select is(
  (select count(*) from public.post_comments where author_id = 'b2000000-0000-0000-0000-000000000002'),
  0::bigint,
  'the blocked person does not see the blocker''s comments either'
);

select tests.login_as('b2000000-0000-0000-0000-000000000002');

delete from public.post_comments where id = 'e2000000-0000-0000-0000-000000000002';
select tests.login_as('a2000000-0000-0000-0000-000000000001');

select is(
  (select count(*) from public.post_comments where id = 'e2000000-0000-0000-0000-000000000003'),
  1::bigint,
  'a friend cannot delete someone else''s comment'
);

delete from public.post_comments where id = 'e2000000-0000-0000-0000-000000000004';

select is(
  (select count(*) from public.post_comments where id = 'e2000000-0000-0000-0000-000000000004'),
  0::bigint,
  'the post author removes anyone''s comment'
);

delete from public.post_comments where id = 'e2000000-0000-0000-0000-000000000003';

select is(
  (select count(*) from public.post_comments where id = 'e2000000-0000-0000-0000-000000000003'),
  0::bigint,
  'a commenter removes their own comment'
);

select lives_ok(
  $$select public.report_content('comment', 'e2000000-0000-0000-0000-000000000001', 'spam', null)$$,
  'a comment can be reported'
);

select is(
  (select snapshot from public.reports where target_type = 'comment' limit 1),
  'Bobs kommentar',
  'the report keeps the comment text'
);

delete from public.posts where id = 'f2000000-0000-0000-0000-000000000001';

select is(
  (select count(*) from public.post_comments),
  0::bigint,
  'comments go with the post'
);

select * from finish();

rollback;
