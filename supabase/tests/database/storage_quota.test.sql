begin;

select plan(18);

select tests.create_user('5c000001-0000-0000-0000-000000000001', 'test_quota_alice', 'Alice');
select tests.create_user('5c000002-0000-0000-0000-000000000002', 'test_quota_bob', 'Bob');
select tests.create_user('5c000003-0000-0000-0000-000000000003', 'test_quota_carol', 'Carol');

insert into public.friendships (requester_id, addressee_id, status) values
  ('5c000001-0000-0000-0000-000000000001', '5c000002-0000-0000-0000-000000000002', 'accepted');

insert into storage.objects (bucket_id, name, owner_id)
select 'avatars', '5c000001-0000-0000-0000-000000000001/a' || i || '.jpg', '5c000001-0000-0000-0000-000000000001'
from generate_series(1, 10) i;

insert into storage.objects (bucket_id, name, owner_id, metadata) values
  ('post-images', '5c000003-0000-0000-0000-000000000003/big.jpg', '5c000003-0000-0000-0000-000000000003', '{"size": 524288000}');

insert into storage.objects (bucket_id, name, owner_id)
select 'post-images', '5c000001-0000-0000-0000-000000000001/p' || i || '.jpg', '5c000001-0000-0000-0000-000000000001'
from generate_series(1, 30) i;

select tests.login_anon();

select is((select count(*)::int from storage.objects), 0, 'a logged-out caller sees no files');

select throws_ok(
  $$select private.storage_upload_allowed('avatars', '5c000001-0000-0000-0000-000000000001/x.jpg')$$,
  '42501',
  null,
  'a logged-out caller cannot run the quota check'
);

select tests.login_as('5c000002-0000-0000-0000-000000000002');

select is(
  (select count(*)::int from storage.objects where owner_id = '5c000001-0000-0000-0000-000000000001'),
  0,
  'a friend sees none of the owner''s unused avatar files'
);

select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('avatars', '5c000002-0000-0000-0000-000000000002/a1.jpg', '5c000002-0000-0000-0000-000000000002')$$,
  'a friend with an empty quota can upload'
);

select tests.login_as('5c000003-0000-0000-0000-000000000003');

select is(
  (select count(*)::int from storage.objects where owner_id = '5c000001-0000-0000-0000-000000000001'),
  0,
  'a stranger sees none of the owner''s files'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('post-images', '5c000003-0000-0000-0000-000000000003/2.jpg', '5c000003-0000-0000-0000-000000000003')$$,
  '42501',
  null,
  'a user over the total size limit cannot upload'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('post-images', '5c000001-0000-0000-0000-000000000001/2.jpg', '5c000003-0000-0000-0000-000000000003')$$,
  '42501',
  null,
  'a stranger still cannot upload into someone else''s folder'
);

select tests.login_as('5c000001-0000-0000-0000-000000000001');

select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('avatars', '5c000001-0000-0000-0000-000000000001/a11.jpg', '5c000001-0000-0000-0000-000000000001')$$,
  '42501',
  null,
  'the owner cannot upload past the file count limit of a bucket'
);

select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('car-photos', '5c000001-0000-0000-0000-000000000001/1.jpg', '5c000001-0000-0000-0000-000000000001')$$,
  'the owner can still upload to a bucket under its limit'
);

select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('avatars', '5c000001-0000-0000-0000-000000000001/a1.jpg', '5c000001-0000-0000-0000-000000000001')
    on conflict (bucket_id, name) do update set updated_at = now()$$,
  'the owner can replace a file in a full bucket'
);

select is(
  (select count(*)::int from storage.objects where bucket_id = 'avatars' and name like '5c000001-%'),
  10,
  'the owner still has exactly the files within the limit'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('car-photos', '5c000001-0000-0000-0000-000000000001/2.gif', '5c000001-0000-0000-0000-000000000001')$$,
  '42501',
  null,
  'a file with an extension that is not an image is refused'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('car-photos', '5c000001-0000-0000-0000-000000000001/noext', '5c000001-0000-0000-0000-000000000001')$$,
  '42501',
  null,
  'a file with no extension is refused'
);

select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('car-photos', '5c000001-0000-0000-0000-000000000001/3.WEBP', '5c000001-0000-0000-0000-000000000001')$$,
  'the extension check ignores case'
);

select is(
  (select count(*)::int from storage.objects where bucket_id = 'car-photos' and name like '5c000001-%'),
  2,
  'the owner sees their car photos'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('post-images', '5c000001-0000-0000-0000-000000000001/p31.jpg', '5c000001-0000-0000-0000-000000000001')$$,
  '42501',
  null,
  'the owner cannot upload more post images than the daily limit'
);

select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('post-images', '5c000001-0000-0000-0000-000000000001/p1.jpg', '5c000001-0000-0000-0000-000000000001')
    on conflict (bucket_id, name) do update set updated_at = now()$$,
  'the owner can replace a post image when at the daily limit'
);

reset role;
update storage.objects set created_at = now() - interval '2 days'
where bucket_id = 'post-images' and name like '5c000001-%';
select tests.login_as('5c000001-0000-0000-0000-000000000001');

select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('post-images', '5c000001-0000-0000-0000-000000000001/p31.jpg', '5c000001-0000-0000-0000-000000000001')$$,
  'the daily limit frees up once the old files are more than 24 hours old'
);

select * from finish();

rollback;
