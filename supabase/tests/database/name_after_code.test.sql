begin;

select plan(19);

insert into auth.users (id, email, raw_user_meta_data) values
  ('ab000001-0000-0000-0000-000000000001', 'name-new@example.test', jsonb_build_object('birth_date', (current_date - interval '16 years')::date::text));

select tests.create_user('bc000002-0000-0000-0000-000000000002', 'test_name_stranger', 'Främling');
select tests.create_user('cd000003-0000-0000-0000-000000000003', 'test_name_friend', 'Kompis');
update public.profiles set onboarded_at = now()
  where id in ('bc000002-0000-0000-0000-000000000002', 'cd000003-0000-0000-0000-000000000003');

insert into public.friendships (requester_id, addressee_id, status) values
  ('ab000001-0000-0000-0000-000000000001', 'cd000003-0000-0000-0000-000000000003', 'accepted');

select is(
  (select username from public.profiles where id = 'ab000001-0000-0000-0000-000000000001'),
  'user_ab000001',
  'a sign-up with only a birth date gets a placeholder username'
);

select is(
  (select birth_year::int from public.user_ages where user_id = 'ab000001-0000-0000-0000-000000000001'),
  extract(year from current_date - interval '16 years')::int,
  'a sign-up with only a birth date stores the birth year'
);

select throws_ok(
  format($$insert into auth.users (id, email, raw_user_meta_data) values
    ('de000004-0000-0000-0000-000000000004', 'name-young@example.test', '{"birth_date": "%s"}')$$,
    (current_date - interval '14 years')::date),
  '23514',
  'Du måste vara minst 15 år för att använda epaRadar.',
  'a sign-up with only a birth date under 15 is refused'
);

select tests.login_anon();

select throws_ok(
  $$select public.username_available('test_name_free')$$,
  '42501',
  null,
  'a logged-out caller cannot check a username'
);

select tests.login_as('bc000002-0000-0000-0000-000000000002');

select is(
  public.username_available('test_name_free'),
  null,
  'a stranger who has finished sign-up learns nothing about usernames'
);

select throws_ok(
  $$update public.profiles set username = 'test_name_renamed' where id = 'bc000002-0000-0000-0000-000000000002'$$,
  '23514',
  'Användarnamnet går inte att ändra.',
  'a finished account cannot change its username'
);

update public.profiles set onboarded_at = null where id = 'bc000002-0000-0000-0000-000000000002';

select isnt(
  (select onboarded_at from public.profiles where id = 'bc000002-0000-0000-0000-000000000002'),
  null,
  'a finished account cannot undo its finish to unlock the username'
);

with upd as (
  update public.profiles set username = 'test_name_taken' where id = 'ab000001-0000-0000-0000-000000000001' returning 1
)
select is((select count(*)::int from upd), 0, 'a stranger cannot set someone else''s username');

select tests.login_as('cd000003-0000-0000-0000-000000000003');

select is(
  public.username_available('test_name_free'),
  null,
  'a friend who has finished sign-up learns nothing about usernames'
);

with upd as (
  update public.profiles set username = 'test_name_taken' where id = 'ab000001-0000-0000-0000-000000000001' returning 1
)
select is((select count(*)::int from upd), 0, 'a friend cannot set someone else''s username');

select tests.login_as('ab000001-0000-0000-0000-000000000001');

select is(public.username_available('test_name_free'), true, 'the owner sees a free username as free');
select is(public.username_available('test_name_friend'), false, 'the owner sees a taken username as taken');
select is(public.username_available('user_ab000001'), true, 'the owner''s own placeholder counts as free');
select is(public.username_available('Fel Namn'), false, 'a username with wrong characters is not free');
select is(public.username_available('ab'), false, 'a too short username is not free');

update public.profiles set username = 'test_name_new', display_name = 'Ny Person'
  where id = 'ab000001-0000-0000-0000-000000000001';

select is(
  (select username from public.profiles where id = 'ab000001-0000-0000-0000-000000000001'),
  'test_name_new',
  'the owner sets a username before finishing sign-up'
);

update public.profiles set onboarded_at = now() where id = 'ab000001-0000-0000-0000-000000000001';

select throws_ok(
  $$update public.profiles set username = 'test_name_newer' where id = 'ab000001-0000-0000-0000-000000000001'$$,
  '23514',
  'Användarnamnet går inte att ändra.',
  'the owner cannot change the username after finishing sign-up'
);

update public.profiles set display_name = 'Nytt Namn' where id = 'ab000001-0000-0000-0000-000000000001';

select is(
  (select display_name from public.profiles where id = 'ab000001-0000-0000-0000-000000000001'),
  'Nytt Namn',
  'the owner can still change the display name after finishing sign-up'
);

select tests.logout();
select set_config('request.jwt.claim.sub', '', true);

update public.profiles set username = 'test_name_admin' where id = 'ab000001-0000-0000-0000-000000000001';

select is(
  (select username from public.profiles where id = 'ab000001-0000-0000-0000-000000000001'),
  'test_name_admin',
  'the server can still rename a username'
);

select * from finish();

rollback;
