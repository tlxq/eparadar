begin;

select plan(30);

insert into auth.users (id, email, raw_user_meta_data) values
  ('a9000001-0000-0000-0000-000000000001', 'age-alice@example.test', jsonb_build_object('username', 'test-age-alice', 'display_name', 'Alice', 'birth_date', (current_date - interval '16 years')::date::text)),
  ('a9000002-0000-0000-0000-000000000002', 'age-bob@example.test', null),
  ('a9000003-0000-0000-0000-000000000003', 'age-carol@example.test', null),
  ('a9000006-0000-0000-0000-000000000006', 'age-dan@example.test', null);

insert into public.age_refusals (email_hash) values (public.hash_email('age-refused@example.test'));

insert into public.profiles (id, username, display_name) values
  ('a9000002-0000-0000-0000-000000000002', 'test-age-bob', 'Bob'),
  ('a9000003-0000-0000-0000-000000000003', 'test-age-carol', 'Carol'),
  ('a9000006-0000-0000-0000-000000000006', 'test-age-dan', 'Dan')
on conflict (id) do update set username = excluded.username, display_name = excluded.display_name;

insert into public.friendships (requester_id, addressee_id, status) values
  ('a9000001-0000-0000-0000-000000000001', 'a9000002-0000-0000-0000-000000000002', 'accepted');

select is(
  (select birth_year::int from public.user_ages where user_id = 'a9000001-0000-0000-0000-000000000001'),
  extract(year from current_date - interval '16 years')::int,
  'sign-up stores only the birth year'
);

select is(
  (select raw_user_meta_data ? 'birth_date' from auth.users where id = 'a9000001-0000-0000-0000-000000000001'),
  false,
  'the full date is scrubbed from the auth metadata'
);

select ok(public.check_minimum_age((current_date - interval '15 years')::date), 'exactly 15 today passes');
select ok(not public.check_minimum_age((current_date - interval '15 years' + interval '1 day')::date), 'turning 15 tomorrow is refused');
select ok(not public.check_minimum_age(null), 'no date is refused');

select throws_ok(
  format($$insert into auth.users (id, email, raw_user_meta_data) values
    ('a9000004-0000-0000-0000-000000000004', 'age-young@example.test', '{"username": "test-age-young", "display_name": "Ung", "birth_date": "%s"}')$$,
    (current_date - interval '14 years 11 months')::date),
  '23514',
  'Du måste vara minst 15 år för att använda epaRadar.',
  'sign-up under 15 is refused'
);

select throws_ok(
  $$insert into auth.users (id, email, raw_user_meta_data) values
    ('a9000005-0000-0000-0000-000000000005', 'age-none@example.test', '{"username": "test-age-none", "display_name": "Ingen"}')$$,
  'P0001',
  'Fyll i ditt födelsedatum.',
  'sign-up from the app without a birth date is refused'
);

select throws_ok(
  format($$insert into auth.users (id, email, raw_user_meta_data) values
    ('a9000007-0000-0000-0000-000000000007', 'age-oldapp-young@example.test', '{"username": "test-age-oldapp-young", "display_name": "Ung", "birth_year": "%s"}')$$,
    extract(year from current_date)::int - 14),
  '23514',
  'Du måste vara minst 15 år för att använda epaRadar.',
  'sign-up from the store app with a birth year under 15 is refused'
);

insert into auth.users (id, email, raw_user_meta_data) values
  ('a9000008-0000-0000-0000-000000000008', 'age-oldapp@example.test', jsonb_build_object('username', 'test-age-oldapp', 'display_name', 'Gammal', 'birth_year', '1990'));

select is(
  (select birth_year::int from public.user_ages where user_id = 'a9000008-0000-0000-0000-000000000008'),
  1990,
  'sign-up from the store app with a birth year still works'
);

select is(
  public.check_sign_up_age('age-young2@example.test', (current_date - interval '14 years')::date),
  false,
  'a logged-out caller is refused under 15 before sign-up'
);

select is(
  (select count(*)::int from public.age_refusals where email_hash = public.hash_email('age-young2@example.test')),
  0,
  'the logged-out pre-check writes no refusal row for the e-mail'
);

select is(
  public.check_sign_up_age('age-young2@example.test', (current_date - interval '30 years')::date),
  true,
  'a date sent for someone else''s e-mail does not lock that e-mail out'
);

select is(
  public.check_sign_up_age('age-refused@example.test', (current_date - interval '20 years')::date),
  public.check_sign_up_age('age-fresh@example.test', (current_date - interval '20 years')::date),
  'the logged-out pre-check answers the same for a refused e-mail as for a fresh one'
);

select is(
  public.check_sign_up_age('age-ok@example.test', (current_date - interval '20 years')::date),
  true,
  'an old enough date passes the pre-check'
);

select tests.login_anon();

select throws_ok(
  $$select count(*) from public.user_ages$$,
  '42501',
  null,
  'a logged-out caller reads no birth years'
);

select throws_ok(
  $$select count(*) from public.age_refusals$$,
  '42501',
  null,
  'a logged-out caller reads no refusals'
);

select throws_ok(
  $$select public.set_my_birth_date(date '2005-01-01')$$,
  '42501',
  null,
  'a logged-out caller cannot set a birth date'
);

select throws_ok(
  $$select public.check_sign_up_age('age-x@example.test', date '1990-01-01')$$,
  '42501',
  null,
  'a logged-out caller cannot call the sign-up check directly'
);

select tests.login_as('a9000003-0000-0000-0000-000000000003');

select is((select count(*)::int from public.user_ages), 0, 'a stranger reads no birth years');

select throws_ok(
  $$select count(*) from public.age_refusals$$,
  '42501',
  null,
  'a stranger reads no refusals'
);

select throws_ok(
  $$select public.check_sign_up_age('age-y@example.test', date '1990-01-01')$$,
  '42501',
  null,
  'a signed-in caller cannot call the sign-up check directly'
);

select throws_ok(
  $$insert into public.user_ages (user_id, birth_year) values ('a9000001-0000-0000-0000-000000000001', 1990)$$,
  '42501',
  null,
  'a stranger cannot insert someone else''s birth year'
);

select is(
  public.set_my_birth_date((current_date - interval '14 years')::date),
  false,
  'a signed-in user under 15 is refused'
);

select is(
  public.set_my_birth_date((current_date - interval '30 years')::date),
  false,
  'and cannot retry with another date'
);

select tests.login_as('a9000002-0000-0000-0000-000000000002');

select is((select count(*)::int from public.user_ages), 0, 'a friend cannot read a birth year');

select is(
  public.set_my_birth_date((current_date - interval '17 years')::date),
  true,
  'an existing user without a birth year can add one'
);

select tests.login_as('a9000006-0000-0000-0000-000000000006');

select throws_ok(
  format($$insert into public.user_ages (user_id, birth_year) values ('a9000006-0000-0000-0000-000000000006', %s)$$,
    extract(year from current_date)::int - 14),
  '23514',
  null,
  'the store app''s own birth year insert is still held to 15'
);

select tests.login_as('a9000001-0000-0000-0000-000000000001');

select is(
  (select birth_year::int from public.user_ages),
  extract(year from current_date - interval '16 years')::int,
  'the owner reads their own birth year'
);

select throws_ok(
  $$update public.user_ages set birth_year = 1990$$,
  '42501',
  null,
  'a birth year cannot be changed afterwards'
);

select is(
  public.set_my_birth_date((current_date - interval '40 years')::date),
  true,
  'a second call changes nothing'
);

select * from finish();

rollback;
