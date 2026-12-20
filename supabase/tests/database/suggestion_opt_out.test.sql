begin;

select plan(16);

select tests.create_user('a6100001-0000-0000-0000-000000000001', 'test_so_owner', 'SoOwner', 30);
select tests.create_user('b6100002-0000-0000-0000-000000000002', 'test_so_friend', 'SoFriend', 30);
select tests.create_user('c6100003-0000-0000-0000-000000000003', 'test_so_hidden', 'SoHidden', 30);
select tests.create_user('d6100004-0000-0000-0000-000000000004', 'test_so_optout', 'SoOptout', 30);
select tests.create_user('e6100005-0000-0000-0000-000000000005', 'test_so_stranger', 'SoStranger', 30);

insert into public.friendships (requester_id, addressee_id, status) values
  ('a6100001-0000-0000-0000-000000000001', 'b6100002-0000-0000-0000-000000000002', 'accepted'),
  ('b6100002-0000-0000-0000-000000000002', 'c6100003-0000-0000-0000-000000000003', 'accepted'),
  ('b6100002-0000-0000-0000-000000000002', 'd6100004-0000-0000-0000-000000000004', 'accepted');

select tests.login_anon();

select throws_ok(
  $$select count(*) from public.hidden_suggestions$$,
  '42501', null,
  'a logged-out caller cannot read hidden suggestions'
);

select throws_ok(
  $$select count(*) from public.privacy_settings$$,
  '42501', null,
  'a logged-out caller cannot read privacy settings'
);

select tests.login_as('a6100001-0000-0000-0000-000000000001');

select results_eq(
  $$select id from public.suggested_polare() order by id$$,
  $$values ('c6100003-0000-0000-0000-000000000003'::uuid), ('d6100004-0000-0000-0000-000000000004'::uuid)$$,
  'the owner is suggested both people their friend knows'
);

select lives_ok(
  $$insert into public.hidden_suggestions (user_id, hidden_id) values ('a6100001-0000-0000-0000-000000000001', 'c6100003-0000-0000-0000-000000000003')$$,
  'the owner hides a suggestion'
);

select results_eq(
  $$select id from public.suggested_polare()$$,
  $$values ('d6100004-0000-0000-0000-000000000004'::uuid)$$,
  'a hidden person is not suggested again'
);

select ok(
  (public.export_my_data() -> 'hidden_suggestions') @> '[{"hidden_id": "c6100003-0000-0000-0000-000000000003"}]'::jsonb,
  'the data export lists the hidden suggestion'
);

select throws_ok(
  $$insert into public.hidden_suggestions (user_id, hidden_id) values ('b6100002-0000-0000-0000-000000000002', 'c6100003-0000-0000-0000-000000000003')$$,
  '42501', null,
  'nobody hides a suggestion for someone else'
);

select tests.login_as('d6100004-0000-0000-0000-000000000004');

select lives_ok(
  $$insert into public.privacy_settings (user_id, suggest_me) values ('d6100004-0000-0000-0000-000000000004', false)$$,
  'a person turns off being suggested'
);

select is(
  (public.export_my_data() -> 'privacy_settings' ->> 'suggest_me'),
  'false',
  'the data export lists the setting'
);

select tests.login_as('a6100001-0000-0000-0000-000000000001');

select is_empty(
  $$select id from public.suggested_polare()$$,
  'someone who turned off being suggested is suggested to nobody'
);

select tests.login_as('b6100002-0000-0000-0000-000000000002');

select is_empty(
  $$select 1 from public.hidden_suggestions$$,
  'a friend does not see what the owner hid'
);

select is_empty(
  $$select 1 from public.privacy_settings$$,
  'a friend does not see someone else''s privacy settings'
);

update public.privacy_settings set suggest_me = true where user_id = 'd6100004-0000-0000-0000-000000000004';

select tests.login_as('e6100005-0000-0000-0000-000000000005');

select is_empty(
  $$select 1 from public.hidden_suggestions union all select 1 from public.privacy_settings$$,
  'a stranger sees no hidden suggestions or privacy settings'
);

select tests.login_as('d6100004-0000-0000-0000-000000000004');

select is(
  (select suggest_me from public.privacy_settings where user_id = 'd6100004-0000-0000-0000-000000000004'),
  false,
  'a friend cannot turn someone else''s setting back on'
);

select tests.login_as('a6100001-0000-0000-0000-000000000001');

select lives_ok(
  $$delete from public.hidden_suggestions where hidden_id = 'c6100003-0000-0000-0000-000000000003'$$,
  'the owner unhides a suggestion'
);

select results_eq(
  $$select id from public.suggested_polare()$$,
  $$values ('c6100003-0000-0000-0000-000000000003'::uuid)$$,
  'an unhidden person is suggested again'
);

select * from finish();
rollback;
