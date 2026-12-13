begin;

select plan(11);

select tests.create_user('a6000000-0000-0000-0000-000000000061', 'test_owner_alice', 'Alice');
select tests.create_user('b6000000-0000-0000-0000-000000000062', 'test_owner_bob', 'Bob');
select tests.create_user('c6000000-0000-0000-0000-000000000063', 'test_owner_carol', 'Carol');

insert into public.friendships (requester_id, addressee_id, status) values
  ('a6000000-0000-0000-0000-000000000061', 'b6000000-0000-0000-0000-000000000062', 'accepted');

insert into public.spots (id, creator_id, kind, name, lat, lng) values
  ('a6000000-0000-0000-0000-0000000000a1', 'a6000000-0000-0000-0000-000000000061', 'ragg', 'Max', 59.3, 18.1);

insert into public.posts (id, author_id, image_url) values
  ('a6000000-0000-0000-0000-0000000000b1', 'a6000000-0000-0000-0000-000000000061',
   'a6000000-0000-0000-0000-000000000061/alice-post');

insert into public.spot_photos (spot_id, author_id, path) values
  ('a6000000-0000-0000-0000-0000000000a1', 'a6000000-0000-0000-0000-000000000061',
   'a6000000-0000-0000-0000-0000000000a1/a6000000-0000-0000-0000-000000000061-1');

select tests.login_anon();

select throws_ok($$select 1 from public.posts$$, '42501', null, 'Logged out cannot read posts');
select throws_ok($$select 1 from public.spot_photos$$, '42501', null, 'Logged out cannot read spot photos');

select tests.login_as('c6000000-0000-0000-0000-000000000063');

select is((select count(*)::int from public.posts where image_url is not null), 0,
  'A stranger sees no post pictures');
select throws_ok(
  $$insert into public.posts (author_id, image_url)
    values ('c6000000-0000-0000-0000-000000000063', 'a6000000-0000-0000-0000-000000000061/alice-post')$$,
  '23514', null, 'A stranger cannot post with Alice''s picture');

select tests.login_as('b6000000-0000-0000-0000-000000000062');

select throws_ok(
  $$insert into public.posts (author_id, image_url)
    values ('b6000000-0000-0000-0000-000000000062', 'a6000000-0000-0000-0000-000000000061/alice-post')$$,
  '23514', null, 'A friend cannot insert a post with the owner''s picture path');
select lives_ok(
  $$insert into public.posts (author_id, image_url)
    values ('b6000000-0000-0000-0000-000000000062', 'b6000000-0000-0000-0000-000000000062/bob-post')$$,
  'A friend can post with a picture in their own folder');
select throws_ok(
  $$update public.posts set image_url = 'a6000000-0000-0000-0000-000000000061/alice-post'
    where author_id = 'b6000000-0000-0000-0000-000000000062'$$,
  null, null, 'A friend cannot update a post to the owner''s picture path');
select throws_ok(
  $$insert into public.spot_photos (spot_id, author_id, path)
    values ('a6000000-0000-0000-0000-0000000000a1', 'b6000000-0000-0000-0000-000000000062',
            'a6000000-0000-0000-0000-0000000000a1/a6000000-0000-0000-0000-000000000061-1')$$,
  '23514', null, 'A friend cannot add a spot photo pointing at the owner''s file');
select lives_ok(
  $$insert into public.spot_photos (spot_id, author_id, path)
    values ('a6000000-0000-0000-0000-0000000000a1', 'b6000000-0000-0000-0000-000000000062',
            'a6000000-0000-0000-0000-0000000000a1/b6000000-0000-0000-0000-000000000062-1')$$,
  'A friend can add a spot photo with their own file');

select tests.login_as('a6000000-0000-0000-0000-000000000061');

select lives_ok(
  $$update public.posts set image_url = 'a6000000-0000-0000-0000-000000000061/alice-post2'
    where id = 'a6000000-0000-0000-0000-0000000000b1'$$,
  'The owner can change their post picture inside their folder');
select throws_ok(
  $$insert into public.spot_photos (spot_id, author_id, path)
    values ('a6000000-0000-0000-0000-0000000000a1', 'a6000000-0000-0000-0000-000000000061',
            'a6000000-0000-0000-0000-0000000000a1/b6000000-0000-0000-0000-000000000062-1')$$,
  '23514', null, 'The owner cannot add a spot photo with someone else''s file name');

select * from finish();
rollback;
