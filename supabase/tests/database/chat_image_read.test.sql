begin;

select plan(7);

select tests.create_user('c1000001-0000-0000-0000-000000000001', 'test_img_owner', 'ImgOwner');
select tests.create_user('c1000002-0000-0000-0000-000000000001', 'test_img_old', 'ImgOld');
select tests.create_user('c1000003-0000-0000-0000-000000000001', 'test_img_new', 'ImgNew');
select tests.create_user('c1000004-0000-0000-0000-000000000001', 'test_img_stranger', 'ImgStranger');

insert into public.conversations (id, is_group) values ('c1000000-1111-0000-0000-000000000001', true);

insert into public.conversation_members (conversation_id, user_id, added_at) values
  ('c1000000-1111-0000-0000-000000000001', 'c1000001-0000-0000-0000-000000000001', now() - interval '2 days'),
  ('c1000000-1111-0000-0000-000000000001', 'c1000002-0000-0000-0000-000000000001', now() - interval '2 days'),
  ('c1000000-1111-0000-0000-000000000001', 'c1000003-0000-0000-0000-000000000001', now() - interval '1 hour');

insert into public.messages (conversation_id, sender_id, body, image_path, created_at) values
  ('c1000000-1111-0000-0000-000000000001', 'c1000001-0000-0000-0000-000000000001', '', 'c1000000-1111-0000-0000-000000000001/old.jpg', now() - interval '1 day'),
  ('c1000000-1111-0000-0000-000000000001', 'c1000001-0000-0000-0000-000000000001', '', 'c1000000-1111-0000-0000-000000000001/new.jpg', now());

insert into storage.objects (bucket_id, name, owner_id) values
  ('chat-images', 'c1000000-1111-0000-0000-000000000001/old.jpg', 'c1000001-0000-0000-0000-000000000001'),
  ('chat-images', 'c1000000-1111-0000-0000-000000000001/new.jpg', 'c1000001-0000-0000-0000-000000000001');

select tests.login_anon();
select is((select count(*)::int from storage.objects where bucket_id = 'chat-images'), 0, 'logged out sees no chat images');

select tests.login_as('c1000004-0000-0000-0000-000000000001');
select is((select count(*)::int from storage.objects where bucket_id = 'chat-images'), 0, 'a stranger sees no chat images');

select tests.login_as('c1000001-0000-0000-0000-000000000001');
select is((select count(*)::int from storage.objects where bucket_id = 'chat-images'), 2, 'the uploader sees both images');

select tests.login_as('c1000002-0000-0000-0000-000000000001');
select is((select count(*)::int from storage.objects where bucket_id = 'chat-images'), 2, 'an early member sees both images');

select tests.login_as('c1000003-0000-0000-0000-000000000001');
select is(
  (select array_agg(name order by name) from storage.objects where bucket_id = 'chat-images'),
  array['c1000000-1111-0000-0000-000000000001/new.jpg'],
  'a member added later sees only images sent after joining'
);
select is((select count(*)::int from public.messages where image_path is not null), 1, 'the message rows match what the storage policy shows');

select tests.login_as('c1000001-0000-0000-0000-000000000001');
select lives_ok(
  $$ insert into storage.objects (bucket_id, name, owner_id)
     values ('chat-images', 'c1000000-1111-0000-0000-000000000001/pending.jpg', 'c1000001-0000-0000-0000-000000000001') $$,
  'a member can still upload an image before sending the message'
);

select * from finish();
rollback;
