begin;

select plan(7);

select tests.create_user('a5000000-0000-0000-0000-000000000051', 'test_setat_owner', 'Owner');
select tests.create_user('b5000000-0000-0000-0000-000000000052', 'test_setat_friend', 'Friend');
select tests.create_user('c5000000-0000-0000-0000-000000000053', 'test_setat_stranger', 'Stranger');

insert into public.friendships (requester_id, addressee_id, status) values
  ('b5000000-0000-0000-0000-000000000052', 'a5000000-0000-0000-0000-000000000051', 'accepted');

select tests.login_as('a5000000-0000-0000-0000-000000000051');

insert into public.locations (user_id, lat, lng, sharing_enabled, status_text, status_set_at) values
  ('a5000000-0000-0000-0000-000000000051', 59.3, 18.1, true, 'Vid macken', now() - interval '5 days');

select ok(
  (select abs(extract(epoch from now() - status_set_at)) < 5 from public.locations
    where user_id = 'a5000000-0000-0000-0000-000000000051'),
  'Owner: setting a status stamps status_set_at with now, whatever the client sends'
);

update public.locations set status_set_at = now() - interval '3 days'
  where user_id = 'a5000000-0000-0000-0000-000000000051';

select ok(
  (select abs(extract(epoch from now() - status_set_at)) < 5 from public.locations
    where user_id = 'a5000000-0000-0000-0000-000000000051'),
  'Owner: status_set_at cannot be moved without changing the status'
);

select tests.login_as('b5000000-0000-0000-0000-000000000052');

select ok(
  (select status_set_at is not null from public.locations
    where user_id = 'a5000000-0000-0000-0000-000000000051'),
  'Friend: reads status_set_at'
);

select tests.login_as('c5000000-0000-0000-0000-000000000053');

select is(
  (select count(status_set_at)::int from public.locations
    where user_id = 'a5000000-0000-0000-0000-000000000051'),
  0,
  'Stranger: cannot read status_set_at'
);

select tests.login_anon();

select throws_ok(
  $$select status_set_at from public.locations$$,
  '42501',
  null,
  'Logged out: cannot read status_set_at'
);

select tests.login_as('a5000000-0000-0000-0000-000000000051');

update public.locations set status_text = 'Hemma'
  where user_id = 'a5000000-0000-0000-0000-000000000051';

select ok(
  (select status_set_at >= now() - interval '5 seconds' from public.locations
    where user_id = 'a5000000-0000-0000-0000-000000000051'),
  'Owner: changing the status restamps status_set_at'
);

update public.locations set status_text = null
  where user_id = 'a5000000-0000-0000-0000-000000000051';

select is(
  (select status_set_at from public.locations where user_id = 'a5000000-0000-0000-0000-000000000051'),
  null,
  'Owner: clearing the status clears status_set_at'
);

select * from finish();

rollback;
