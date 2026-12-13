begin;

select plan(8);

select tests.create_user('c2000001-0000-0000-0000-000000000001', 'test_sre_owner', 'SreOwner');
select tests.create_user('c2000002-0000-0000-0000-000000000001', 'test_sre_friend', 'SreFriend');
select tests.create_user('c2000003-0000-0000-0000-000000000001', 'test_sre_stranger', 'SreStranger');

insert into public.friendships (requester_id, addressee_id, status) values
  ('c2000001-0000-0000-0000-000000000001', 'c2000002-0000-0000-0000-000000000001', 'accepted');

insert into public.locations (user_id, lat, lng, sharing_enabled, status_text, updated_at) values
  ('c2000001-0000-0000-0000-000000000001', 59.3, 18.1, true, 'Vid macken', now());

select tests.login_anon();
select throws_ok($$select count(*) from public.locations$$, '42501', null, 'logged out reads no locations');

select tests.login_as('c2000003-0000-0000-0000-000000000001');
select is((select count(*)::int from public.locations), 0, 'a stranger sees no locations');

select tests.login_as('c2000002-0000-0000-0000-000000000001');
select is((select status_text from public.locations where user_id = 'c2000001-0000-0000-0000-000000000001'), 'Vid macken', 'a friend sees a live status');

select tests.logout();
alter table public.locations disable trigger locations_status_expiry;
update public.locations set status_expires_at = now() - interval '1 second' where user_id = 'c2000001-0000-0000-0000-000000000001';
alter table public.locations enable trigger locations_status_expiry;

select tests.login_as('c2000002-0000-0000-0000-000000000001');
select is((select count(*)::int from public.locations where status_text is not null), 0, 'a friend never reads an expired status, even before the cleanup');

select tests.login_as('c2000001-0000-0000-0000-000000000001');
select is((select count(*)::int from public.locations), 1, 'the owner still sees their own row');

select tests.logout();
select public.clear_expired_status();
select is((select status_text from public.locations where user_id = 'c2000001-0000-0000-0000-000000000001'), null, 'the minute cleanup clears an expired status');

select tests.login_as('c2000002-0000-0000-0000-000000000001');
select is((select count(*)::int from public.locations where user_id = 'c2000001-0000-0000-0000-000000000001'), 1, 'the friend sees the position again once the status is cleared');

select tests.login_as('c2000003-0000-0000-0000-000000000001');
select throws_ok($$ select public.clear_expired_status() $$, '42501', null, 'the cleanup is not callable by users');

select * from finish();
rollback;
