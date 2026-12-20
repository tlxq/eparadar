begin;

select plan(30);

select tests.create_user('a7000001-0000-0000-0000-000000000001', 'test_problem_alice', 'Alice');
select tests.create_user('b7000002-0000-0000-0000-000000000002', 'test_problem_bob', 'Bob');
select tests.create_user('c7000003-0000-0000-0000-000000000003', 'test_problem_carol', 'Carol');

insert into public.friendships (requester_id, addressee_id, status) values
  ('a7000001-0000-0000-0000-000000000001', 'b7000002-0000-0000-0000-000000000002', 'accepted');

delete from vault.secrets where name in ('edge_function_secret_key', 'notify_report_function_url');
select vault.create_secret('test_key', 'edge_function_secret_key');
select vault.create_secret('http://localhost:9/notify-report', 'notify_report_function_url');

create temp table queued_before as select count(*)::int as n from net.http_request_queue;
grant select on queued_before to public;

select hasnt_index('public', 'problem_reports', 'problem_reports_time_idx', 'problem reports have no index on created_at alone');
select has_index('public', 'problem_reports', 'problem_reports_reporter_time_idx', array['reporter_id', 'created_at'], 'the rate limit reads reporter and time from an index');
select has_index('public', 'problem_reports', 'problem_reports_unmailed_idx', 'created_at', 'the mail retry reads unmailed reports from an index');

select tests.login_anon();

select throws_ok(
  $$select count(*) from public.problem_reports$$,
  '42501',
  null,
  'a logged-out caller cannot read problem reports'
);

select throws_ok(
  $$select public.report_problem('Kartan laddar inte')$$,
  '42501',
  null,
  'a logged-out caller cannot send a problem report'
);

select is(
  (select count(*)::int from storage.objects where bucket_id = 'problem-screenshots'),
  0,
  'a logged-out caller sees no problem screenshots'
);

select tests.login_as('a7000001-0000-0000-0000-000000000001');

select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('problem-screenshots', 'a7000001-0000-0000-0000-000000000001/1.jpg', 'a7000001-0000-0000-0000-000000000001')$$,
  'the owner uploads a screenshot to their own folder'
);

select lives_ok(
  $$select public.report_problem('Kartan laddar inte', 'tabs/map', '1.0.0', 'Testtelefon (Android 15)',
    'a7000001-0000-0000-0000-000000000001/1.jpg')$$,
  'the owner sends a problem report with the screenshot'
);

select throws_ok(
  $$select count(*) from public.problem_reports$$,
  '42501',
  null,
  'the owner cannot read the reports table directly'
);

select is(
  jsonb_array_length(public.export_my_data() -> 'problem_reports'),
  1,
  'the owner''s data export holds their problem report'
);

select throws_ok(
  $$select public.report_problem('   ')$$,
  'Skriv kort vad som hände.',
  'an empty message is refused'
);

select tests.login_as('c7000003-0000-0000-0000-000000000003');

select throws_ok(
  $$select count(*) from public.problem_reports$$,
  '42501',
  null,
  'a stranger cannot read problem reports'
);

select is(
  (select count(*)::int from storage.objects where bucket_id = 'problem-screenshots'),
  0,
  'a stranger sees no problem screenshots'
);

select throws_ok(
  $$select public.report_problem('Hej', null, null, null, 'a7000001-0000-0000-0000-000000000001/1.jpg')$$,
  'Hittade inte bilden. Testa igen.',
  'a stranger cannot attach someone else''s screenshot'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('problem-screenshots', 'a7000001-0000-0000-0000-000000000001/2.jpg', 'c7000003-0000-0000-0000-000000000003')$$,
  '42501',
  null,
  'a stranger cannot upload into someone else''s folder'
);

select tests.login_as('b7000002-0000-0000-0000-000000000002');

select throws_ok(
  $$select count(*) from public.problem_reports$$,
  '42501',
  null,
  'a friend cannot read problem reports'
);

select is(
  (select count(*)::int from storage.objects where bucket_id = 'problem-screenshots'),
  0,
  'a friend sees none of the owner''s screenshots'
);

select is(
  jsonb_array_length(public.export_my_data() -> 'problem_reports'),
  0,
  'a friend''s data export holds none of the owner''s reports'
);

select throws_ok(
  $$select public.purge_expired_problem_reports()$$,
  '42501',
  null,
  'a signed-in user cannot run the purge'
);

select tests.login_as('a7000001-0000-0000-0000-000000000001');

select public.report_problem('Rapport ' || i) from generate_series(2, 5) i;

select throws_ok(
  $$select public.report_problem('En till')$$,
  'Du har skickat många rapporter på kort tid. Vänta en stund och testa igen.',
  'a sixth report within the hour is refused'
);

select tests.logout();

select is(
  (select count(*)::int from net.http_request_queue) - (select n from queued_before),
  5,
  'every report queues one mail'
);

select is(
  (select count(*)::int from public.problem_reports
   where reporter_id = 'a7000001-0000-0000-0000-000000000001' and mailed_at is null),
  0,
  'a mailed report is marked as mailed'
);

select tests.login_as('c7000003-0000-0000-0000-000000000003');

select throws_ok(
  $$select public.release_problem_mail((select id from public.problem_reports limit 1))$$,
  '42501',
  null,
  'a stranger cannot mark a report as unmailed'
);

select tests.logout();

select tests.login_service();
select public.release_problem_mail(
  (select id from public.problem_reports
   where reporter_id = 'a7000001-0000-0000-0000-000000000001' order by created_at limit 1)
);
reset role;

update public.problem_reports set created_at = now() - interval '20 minutes'
where reporter_id = 'a7000001-0000-0000-0000-000000000001' and mailed_at is null;

select is(public.flush_problem_mails(), 1, 'a report whose mail failed is sent again');

select is(
  (select count(*)::int from net.http_request_queue) - (select n from queued_before),
  6,
  'the retry queues one more mail'
);

select is(
  (select count(*)::int from cron.job where jobname = 'flush-problem-mails'),
  1,
  'the retry runs on a schedule'
);

update public.problem_reports set expires_at = now() - interval '1 minute'
where reporter_id = 'a7000001-0000-0000-0000-000000000001';

select is(public.purge_expired_problem_reports(), 5, 'expired reports are deleted');

select is(
  (select count(*)::int from public.storage_cleanup
   where bucket = 'problem-screenshots' and path = 'a7000001-0000-0000-0000-000000000001/1.jpg'),
  1,
  'an expired report''s screenshot is queued for removal'
);

insert into storage.objects (bucket_id, name, owner_id, created_at) values
  ('problem-screenshots', 'c7000003-0000-0000-0000-000000000003/old.jpg', 'c7000003-0000-0000-0000-000000000003', now() - interval '2 days');

select public.queue_orphan_storage_files();

select is(
  (select count(*)::int from public.storage_cleanup
   where bucket = 'problem-screenshots' and path = 'c7000003-0000-0000-0000-000000000003/old.jpg'),
  1,
  'a screenshot no report points at is swept up'
);

select is(
  (select count(*)::int from cron.job where jobname = 'purge-expired-problem-reports'),
  1,
  'the purge runs on a schedule'
);

select * from finish();
rollback;
