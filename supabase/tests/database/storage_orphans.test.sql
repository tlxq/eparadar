begin;

select plan(13);

select tests.create_user('a2000001-0000-0000-0000-000000000001', 'test-orphan-owner', 'OrphanOwner');
select tests.create_user('b2000002-0000-0000-0000-000000000001', 'test-orphan-stranger', 'OrphanStranger');
select tests.create_user('c2000003-0000-0000-0000-000000000001', 'test-orphan-friend', 'OrphanFriend');

insert into public.friendships (requester_id, addressee_id, status) values
  ('a2000001-0000-0000-0000-000000000001', 'c2000003-0000-0000-0000-000000000001', 'accepted');

update public.profiles
set avatar_url = 'a2000001-0000-0000-0000-000000000001/avatar-current.jpg'
where id = 'a2000001-0000-0000-0000-000000000001';

insert into public.cars (id, owner_id, make, model, photo_url) values
  ('d2000004-0000-0000-0000-000000000001', 'a2000001-0000-0000-0000-000000000001', 'Volvo', 'Duett',
   'http://x/storage/v1/object/public/car-photos/a2000001-0000-0000-0000-000000000001/kept.jpg?t=1');

insert into public.posts (id, author_id, image_url) values
  ('e2000005-0000-0000-0000-000000000001', 'a2000001-0000-0000-0000-000000000001',
   'a2000001-0000-0000-0000-000000000001/post-kept.jpg');

insert into storage.objects (bucket_id, name, owner_id, created_at) values
  ('avatars', 'a2000001-0000-0000-0000-000000000001/avatar-current.jpg', 'a2000001-0000-0000-0000-000000000001', now() - interval '3 days'),
  ('avatars', 'a2000001-0000-0000-0000-000000000001/avatar-old.jpg', 'a2000001-0000-0000-0000-000000000001', now() - interval '3 days'),
  ('avatars', 'a2000001-0000-0000-0000-000000000001/avatar-new.jpg', 'a2000001-0000-0000-0000-000000000001', now() - interval '1 hour'),
  ('car-photos', 'a2000001-0000-0000-0000-000000000001/kept.jpg', 'a2000001-0000-0000-0000-000000000001', now() - interval '3 days'),
  ('car-photos', 'a2000001-0000-0000-0000-000000000001/gone.jpg', 'a2000001-0000-0000-0000-000000000001', now() - interval '3 days'),
  ('post-images', 'a2000001-0000-0000-0000-000000000001/post-kept.jpg', 'a2000001-0000-0000-0000-000000000001', now() - interval '3 days'),
  ('post-images', 'a2000001-0000-0000-0000-000000000001/post-gone.jpg', 'a2000001-0000-0000-0000-000000000001', now() - interval '3 days'),
  ('chat-images', 'f2000006-0000-0000-0000-000000000001/gone.jpg', 'a2000001-0000-0000-0000-000000000001', now() - interval '3 days'),
  ('group-avatars', 'f2000006-0000-0000-0000-000000000001/gone.jpg', 'a2000001-0000-0000-0000-000000000001', now() - interval '3 days'),
  ('spot-photos', 'f2000007-0000-0000-0000-000000000001/gone.jpg', 'a2000001-0000-0000-0000-000000000001', now() - interval '3 days');

select tests.login_anon();
select throws_ok($$select public.queue_orphan_storage_files()$$, '42501', null, 'a logged-out caller cannot run the sweep');

select tests.login_as('b2000002-0000-0000-0000-000000000001');
select throws_ok($$select public.queue_orphan_storage_files()$$, '42501', null, 'a stranger cannot run the sweep');

select tests.login_as('c2000003-0000-0000-0000-000000000001');
select throws_ok($$select public.queue_orphan_storage_files()$$, '42501', null, 'a friend cannot run the sweep');

select tests.login_as('a2000001-0000-0000-0000-000000000001');
select throws_ok($$select public.queue_orphan_storage_files()$$, '42501', null, 'the owner cannot run the sweep');

select tests.logout();
select public.queue_orphan_storage_files();

select is(
  (select count(*)::int from public.storage_cleanup where bucket = 'avatars' and path like '%avatar-old.jpg'),
  1, 'an old avatar no profile points at is queued'
);
select is(
  (select count(*)::int from public.storage_cleanup where path like '%avatar-current.jpg'),
  0, 'the current avatar stays'
);
select is(
  (select count(*)::int from public.storage_cleanup where path like '%avatar-new.jpg'),
  0, 'an orphan younger than 24 hours stays'
);
select is(
  (select array_agg(bucket order by bucket) from public.storage_cleanup where path like '%/gone.jpg'),
  array['car-photos', 'chat-images', 'group-avatars', 'spot-photos'],
  'orphans in car, chat, group and spot buckets are queued'
);
select is(
  (select count(*)::int from public.storage_cleanup where path like '%/post-gone.jpg'),
  1, 'an orphan post image is queued'
);
select is(
  (select count(*)::int from public.storage_cleanup where path like '%/kept.jpg' or path like '%/post-kept.jpg'),
  0, 'a car photo and a post image with their rows stay'
);
select is(
  (select public.queue_orphan_storage_files()),
  0, 'a second run queues nothing new'
);
select is(
  (select count(*)::int from storage.objects where bucket_id = 'avatars' and name like '%avatar-old.jpg'),
  1, 'the sweep only queues; the Storage API deletes'
);
select is(
  (select count(*)::int from cron.job where jobname = 'queue-orphan-storage-files'),
  1, 'the nightly job is scheduled'
);

select * from finish();
rollback;
