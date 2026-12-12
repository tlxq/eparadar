begin;

select plan(14);

select tests.create_user('c3000000-0000-0000-0000-000000000001', 'test_push_alice', 'Alice');
select tests.create_user('d3000000-0000-0000-0000-000000000002', 'test_push_bob', 'Bob');
select tests.create_user('e3000000-0000-0000-0000-000000000003', 'test_push_carol', 'Carol');

insert into public.friendships (requester_id, addressee_id, status) values
  ('c3000000-0000-0000-0000-000000000001', 'e3000000-0000-0000-0000-000000000003', 'accepted');

select tests.login_as('c3000000-0000-0000-0000-000000000001');

select lives_ok(
  $$insert into public.push_tokens (user_id, token, platform) values ('c3000000-0000-0000-0000-000000000001', 'expo-token-a', 'android')$$,
  'a user can register their own push token'
);

select throws_ok(
  $$insert into public.push_tokens (user_id, token, platform) values ('d3000000-0000-0000-0000-000000000002', 'expo-token-hijack', 'android')$$,
  'new row violates row-level security policy for table "push_tokens"',
  'a user cannot register a push token claiming someone else as user_id'
);

select throws_ok(
  $$insert into public.push_tokens (user_id, token, platform) values ('c3000000-0000-0000-0000-000000000001', 'expo-token-b', 'desktop')$$,
  'new row for relation "push_tokens" violates check constraint "push_tokens_platform_check"',
  'platform is constrained to ios/android/web'
);

select is(
  (select count(*)::int from public.push_tokens),
  1,
  'the owner sees exactly their own token'
);

select lives_ok(
  $$insert into public.push_tokens (user_id, token, platform) values ('c3000000-0000-0000-0000-000000000001', 'expo-token-a', 'android') on conflict (user_id, token) do update set platform = excluded.platform$$,
  're-registering the same token on a later login (upsert on conflict) does not violate RLS'
);

select tests.login_anon();

select throws_ok(
  $$select count(*) from public.push_tokens$$,
  '42501',
  null,
  'logged out cannot read tokens'
);

select throws_ok(
  $$insert into public.push_tokens (user_id, token, platform) values ('c3000000-0000-0000-0000-000000000001', 'expo-token-anon', 'android')$$,
  '42501',
  null,
  'logged out cannot register a token'
);

select tests.login_as('e3000000-0000-0000-0000-000000000003');

select is((select count(*)::int from public.push_tokens), 0, 'a friend sees none of the owner''s tokens');

with del as (
  delete from public.push_tokens where token = 'expo-token-a' returning 1
)
select is((select count(*)::int from del), 0, 'a friend cannot delete the owner''s token');

select tests.login_as('d3000000-0000-0000-0000-000000000002');

select is((select count(*)::int from public.push_tokens), 0, 'a stranger sees none of the owner''s tokens');

select lives_ok(
  $$insert into public.push_tokens (user_id, token, platform) values ('d3000000-0000-0000-0000-000000000002', 'expo-token-a', 'android') on conflict (user_id, token) do update set platform = excluded.platform$$,
  'the next user to sign in on the same phone registers its token'
);

select tests.logout();

select results_eq(
  $$select user_id from public.push_tokens where token = 'expo-token-a'$$,
  $$values ('d3000000-0000-0000-0000-000000000002'::uuid)$$,
  'the phone''s token now belongs only to the user signed in on it'
);

select tests.login_as('d3000000-0000-0000-0000-000000000002');

with del as (
  delete from public.push_tokens where token = 'expo-token-a' returning 1
)
select is((select count(*)::int from del), 1, 'signing out deletes the phone''s own token');

select tests.logout();

select is(
  (select count(*)::int from public.push_tokens where token = 'expo-token-a'),
  0,
  'after sign-out no one gets pushes on that phone'
);

select * from finish();

rollback;
