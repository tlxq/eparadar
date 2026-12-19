begin;

select plan(23);

select tests.create_user('5b000001-0000-0000-0000-000000000001', 'test_store_alice', 'Alice');
select tests.create_user('5b000002-0000-0000-0000-000000000002', 'test_store_bob', 'Bob');
select tests.create_user('5b000003-0000-0000-0000-000000000003', 'test_store_carol', 'Carol');

insert into public.friendships (requester_id, addressee_id, status) values
  ('5b000001-0000-0000-0000-000000000001', '5b000002-0000-0000-0000-000000000002', 'accepted');

insert into public.posts (author_id, body, image_url) values
  ('5b000001-0000-0000-0000-000000000001', 'Ny lack', '5b000001-0000-0000-0000-000000000001/1.jpg');

insert into storage.objects (bucket_id, name, owner_id) values
  ('post-images', '5b000001-0000-0000-0000-000000000001/1.jpg', '5b000001-0000-0000-0000-000000000001'),
  ('avatars', '5b000001-0000-0000-0000-000000000001/avatar.jpg', '5b000001-0000-0000-0000-000000000001'),
  ('avatars', '5b000001-0000-0000-0000-000000000001/old.jpg', '5b000001-0000-0000-0000-000000000001');

update public.profiles set avatar_url = '5b000001-0000-0000-0000-000000000001/avatar.jpg'
where id = '5b000001-0000-0000-0000-000000000001';

insert into public.spots (id, creator_id, kind, name, lat, lng) values
  ('5b0000a1-0000-0000-0000-000000000001', '5b000001-0000-0000-0000-000000000001', 'ragg', 'Torget', 59.3, 18.1);

select is(
  (select count(*)::int from storage.buckets
    where file_size_limit is null or allowed_mime_types is null),
  0,
  'every bucket has a size limit and allowed file types'
);

select is(
  (select public from storage.buckets where id = 'post-images'),
  false,
  'post images are not in a public bucket'
);

select is(
  (select public from storage.buckets where id = 'avatars'),
  false,
  'avatars are not in a public bucket'
);

select is(
  (select count(*)::int from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and roles <> '{authenticated}'),
  0,
  'every storage policy is for logged-in users only'
);

select tests.login_anon();

select is((select count(*)::int from storage.objects), 0, 'a logged-out caller cannot list any files');

select tests.login_as('5b000003-0000-0000-0000-000000000003');

select is(
  (select count(*)::int from storage.objects where bucket_id = 'post-images'),
  0,
  'a stranger cannot read a post image'
);

select is(
  (select count(*)::int from storage.objects where bucket_id = 'avatars' and name = '5b000001-0000-0000-0000-000000000001/avatar.jpg'),
  0,
  'a stranger cannot read the avatar of a profile they cannot see'
);

select is(
  (select count(*)::int from public.find_polare('test_store_alice')),
  1,
  'the stranger finds the profile by exact username'
);

select is(
  (select count(*)::int from storage.objects where bucket_id = 'avatars' and name = '5b000001-0000-0000-0000-000000000001/avatar.jpg'),
  1,
  'someone who found the profile can read the avatar it shows'
);

select is(
  (select count(*)::int from storage.objects where bucket_id = 'avatars' and name = '5b000001-0000-0000-0000-000000000001/old.jpg'),
  0,
  'a stranger cannot read an avatar file no profile shows'
);

select throws_ok(
  $$select public.update_my_profile('Carol', null, '5b000001-0000-0000-0000-000000000001/avatar.jpg')$$,
  '23514',
  null,
  'a stranger cannot point their profile at someone else''s avatar file'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('post-images', '5b000001-0000-0000-0000-000000000001/2.jpg', '5b000003-0000-0000-0000-000000000003')$$,
  '42501',
  null,
  'a stranger cannot upload into someone else''s post folder'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('spot-photos', '5b0000a1-0000-0000-0000-000000000001/5b000003-0000-0000-0000-000000000003-1.jpg', '5b000003-0000-0000-0000-000000000003')$$,
  '42501',
  null,
  'a stranger cannot upload to a spot they cannot see'
);

select tests.login_as('5b000002-0000-0000-0000-000000000002');

select is(
  (select count(*)::int from storage.objects where bucket_id = 'post-images'),
  1,
  'a friend can read the image of a post they can see'
);

select is(
  (select count(*)::int from storage.objects where bucket_id = 'avatars' and name like '5b000001-%'),
  1,
  'a friend sees only the avatar the profile shows'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('spot-photos', '5b0000a1-0000-0000-0000-000000000001/5b000001-0000-0000-0000-000000000001-1.jpg', '5b000002-0000-0000-0000-000000000002')$$,
  '42501',
  null,
  'a friend cannot upload a spot photo under someone else''s name'
);

select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('spot-photos', '5b0000a1-0000-0000-0000-000000000001/5b000002-0000-0000-0000-000000000002-1.jpg', '5b000002-0000-0000-0000-000000000002')$$,
  'a friend can upload a spot photo under their own name'
);

select tests.login_as('5b000001-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from storage.objects where bucket_id = 'post-images'),
  1,
  'the owner can read their own post image'
);

select is(
  (select count(*)::int from storage.objects where bucket_id = 'avatars' and name like '5b000001-%'),
  2,
  'the owner can read all their own avatar files'
);

select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('post-images', '5b000001-0000-0000-0000-000000000001/3.jpg', '5b000001-0000-0000-0000-000000000001')$$,
  'the owner can upload into their own post folder'
);

select lives_ok(
  $$select public.update_my_profile('Alice', null, '5b000001-0000-0000-0000-000000000001/old.jpg')$$,
  'the owner can switch to another of their own avatar files'
);

select tests.login_as('5b000003-0000-0000-0000-000000000003');

select is(
  (select array_agg(name order by name) from storage.objects where bucket_id = 'avatars' and name like '5b000001-%'),
  array['5b000001-0000-0000-0000-000000000001/old.jpg']::text[],
  'after a switch the finder sees only the new avatar, not the replaced one'
);

reset role;

select throws_ok(
  $$update public.profiles set avatar_url = '5b000002-0000-0000-0000-000000000002/avatar.jpg'
    where id = '5b000001-0000-0000-0000-000000000001'$$,
  '23514',
  null,
  'a profile cannot point at a file in another user''s folder, even by a direct update'
);

select * from finish();

rollback;
