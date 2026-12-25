begin;

select plan(10);

select tests.create_user('c5000001-0000-0000-0000-000000000001', 'test_ph_owner', 'PhOwner', 16);
select tests.create_user('c5000002-0000-0000-0000-000000000001', 'test_ph_friend', 'PhFriend', 16);
select tests.create_user('c5000003-0000-0000-0000-000000000001', 'test_ph_stranger', 'PhStranger', 16);

insert into public.friendships (requester_id, addressee_id, status) values
  ('c5000001-0000-0000-0000-000000000001', 'c5000002-0000-0000-0000-000000000001', 'accepted');

select is(
  (select count(*)::int from pg_proc where pronamespace = 'private'::regnamespace),
  14,
  'the policy helpers live in the private schema'
);
select is(
  (select count(*)::int from pg_proc where pronamespace = 'public'::regnamespace
     and proname in ('can_see_message', 'can_see_profile', 'has_any_friendship_row', 'is_blocked_between',
       'is_blocked_by_me', 'is_blocked_direct_chat', 'is_conversation_member', 'is_friend', 'is_group_member',
       'meetup_here_now_count', 'meetup_interest_count', 'same_age_group', 'storage_upload_allowed')),
  0,
  'no policy helper is left in the API schema'
);
select ok(
  not has_schema_privilege('anon', 'private', 'usage'),
  'a logged-out caller cannot reach the private schema'
);
select ok(
  not exists (
    select 1 from pg_proc where pronamespace = 'private'::regnamespace
      and has_function_privilege('anon', oid, 'execute')
  ),
  'a logged-out caller cannot run a policy helper'
);

select tests.login_as('c5000001-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from public.profiles where id = 'c5000001-0000-0000-0000-000000000001'),
  1,
  'the owner still reads their own profile through the moved helpers'
);
select is(
  (select count(*)::int from public.profiles where id = 'c5000002-0000-0000-0000-000000000001'),
  1,
  'the owner still reads a friend''s profile'
);

select tests.login_as('c5000002-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from public.profiles where id = 'c5000001-0000-0000-0000-000000000001'),
  1,
  'a friend still reads the owner''s profile'
);

select tests.login_as('c5000003-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from public.profiles where id = 'c5000001-0000-0000-0000-000000000001'),
  0,
  'a stranger still cannot read the owner''s profile'
);
select lives_ok(
  $$select public.send_friend_request('c5000001-0000-0000-0000-000000000001')$$,
  'a function that calls a moved helper still runs'
);

select tests.login_anon();
select throws_ok(
  $$select count(*) from public.profiles$$,
  '42501',
  null,
  'a logged-out caller still reads no profile'
);

select * from finish();
rollback;
