begin;

select plan(9);

select tests.create_user('a3000000-0000-0000-0000-000000000001', 'test_live_alice', 'Alice');
select tests.create_user('b3000000-0000-0000-0000-000000000002', 'test_live_bob', 'Bob');
select tests.create_user('c3000000-0000-0000-0000-000000000003', 'test_live_carol', 'Carol');

insert into public.friendships (requester_id, addressee_id, status) values
  ('a3000000-0000-0000-0000-000000000001', 'b3000000-0000-0000-0000-000000000002', 'accepted');

insert into public.posts (id, author_id, body) values
  ('f3000000-0000-0000-0000-000000000001', 'a3000000-0000-0000-0000-000000000001', 'Alices inlägg');
insert into public.post_comments (post_id, author_id, body) values
  ('f3000000-0000-0000-0000-000000000001', 'a3000000-0000-0000-0000-000000000001', 'Alices kommentar');
insert into public.post_reactions (post_id, user_id, emoji) values
  ('f3000000-0000-0000-0000-000000000001', 'a3000000-0000-0000-0000-000000000001', '🔥');

select is(
  (select count(*)::int from pg_publication_tables
   where pubname = 'supabase_realtime' and schemaname = 'public'
     and tablename in ('posts', 'post_reactions', 'post_comments')),
  3,
  'posts, reactions and comments are in the realtime publication'
);

select tests.login_anon();

select throws_ok(
  $$select count(*) from public.posts$$,
  '42501',
  null,
  'a logged-out caller reads no posts, so gets no realtime rows'
);

select tests.login_as('c3000000-0000-0000-0000-000000000003');

select is(
  (select count(*)::int from public.posts) + (select count(*)::int from public.post_comments) + (select count(*)::int from public.post_reactions),
  0,
  'a stranger reads no post, comment or reaction, so gets no realtime rows'
);

select tests.login_as('b3000000-0000-0000-0000-000000000002');

select is((select count(*)::int from public.posts), 1, 'a friend reads the post');
select is((select count(*)::int from public.post_comments), 1, 'a friend reads the comment');
select is((select count(*)::int from public.post_reactions), 1, 'a friend reads the reaction');

select tests.login_as('a3000000-0000-0000-0000-000000000001');

select is((select count(*)::int from public.posts), 1, 'the owner reads the post');
select is((select count(*)::int from public.post_comments), 1, 'the owner reads the comment');
select is((select count(*)::int from public.post_reactions), 1, 'the owner reads the reaction');

select * from finish();
rollback;
