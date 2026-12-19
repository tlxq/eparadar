begin;

select plan(9);

select tests.create_user('c3000001-0000-0000-0000-000000000001', 'test_rps_owner', 'RpsOwner');
select tests.create_user('c3000002-0000-0000-0000-000000000001', 'test_rps_friend', 'RpsFriend');
select tests.create_user('c3000003-0000-0000-0000-000000000001', 'test_rps_stranger', 'RpsStranger');

insert into public.friendships (requester_id, addressee_id, status) values
  ('c3000001-0000-0000-0000-000000000001', 'c3000002-0000-0000-0000-000000000001', 'accepted');

insert into public.profile_bios (user_id, bio) values
  ('c3000001-0000-0000-0000-000000000001', 'rps owner bio');

select tests.login_anon();

select throws_ok(
  $$ select public.report_content('profile', 'c3000001-0000-0000-0000-000000000001', 'spam') $$,
  '42501',
  null,
  'a logged-out caller cannot report a profile'
);

select tests.login_as('c3000001-0000-0000-0000-000000000001');

select throws_ok(
  $$ select public.report_content('profile', 'c3000001-0000-0000-0000-000000000001', 'spam') $$,
  'P0001',
  'Du kan inte rapportera dig själv.',
  'the owner cannot report their own profile'
);

select tests.login_as('c3000002-0000-0000-0000-000000000001');
select count(*) from public.find_polare('test_rps_owner');

select lives_ok(
  $$ select public.report_content('profile', 'c3000001-0000-0000-0000-000000000001', 'spam') $$,
  'a friend reports a profile with a bio'
);

select lives_ok(
  $$ select public.report_content('profile', 'c3000001-0000-0000-0000-000000000001', 'spam') $$,
  'a friend who reports the same profile again gets no error'
);

select is(
  (select count(*)::int from public.reports
   where reporter_id = 'c3000002-0000-0000-0000-000000000001' and target_type = 'profile'),
  1,
  'the same profile reported twice by a friend is one report'
);

select ok(
  (select snapshot like '%rps owner bio%' from public.reports
   where reporter_id = 'c3000002-0000-0000-0000-000000000001' and target_type = 'profile'),
  'a friend''s report snapshot has the bio'
);

select tests.login_as('c3000003-0000-0000-0000-000000000001');
select count(*) from public.find_polare('test_rps_owner');

select public.report_content('profile', 'c3000001-0000-0000-0000-000000000001', 'spam');
select public.report_content('profile', 'c3000001-0000-0000-0000-000000000001', 'spam');

select is(
  (select count(*)::int from public.reports
   where reporter_id = 'c3000003-0000-0000-0000-000000000001' and target_type = 'profile'),
  1,
  'the same profile reported twice by a stranger is one report'
);

select ok(
  (select snapshot not like '%rps owner bio%' from public.reports
   where reporter_id = 'c3000003-0000-0000-0000-000000000001' and target_type = 'profile'),
  'a stranger''s report snapshot leaves out the bio'
);

select hasnt_function('public', 'attach_profile_bio_to_report', 'the helper that read any bio is gone');

select * from finish();
rollback;
