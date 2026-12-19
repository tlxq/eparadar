begin;

select plan(40);

select tests.create_user('aaaaaaaa-0000-0000-0000-000000000001', 'test_cap_alice', 'Alice');
select tests.create_user('bbbbbbbb-0000-0000-0000-000000000002', 'test_cap_bob', 'Bob');
select tests.create_user('cccccccc-0000-0000-0000-000000000003', 'test_cap_carol', 'Carol');
select tests.create_user('dddddddd-0000-0000-0000-000000000004', 'test_cap_dave', 'Dave');
select tests.create_user('eeeeeeee-0000-0000-0000-000000000005', 'test_cap_erin', 'Erin');

insert into public.friendships (requester_id, addressee_id, status) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002', 'accepted');

delete from vault.secrets where name in ('edge_function_secret_key', 'notify_report_function_url');
select vault.create_secret('test_key', 'edge_function_secret_key');
select vault.create_secret('http://localhost:9/notify-report', 'notify_report_function_url');

select tests.login_anon();

select throws_ok(
  $$select count(*) from public.report_mails$$,
  '42501',
  null,
  'a logged-out caller cannot read the mail log'
);

select tests.login_as('cccccccc-0000-0000-0000-000000000003');
select count(*) from public.find_polare('test_cap_alice');
select count(*) from public.find_polare('test_cap_bob');

select lives_ok(
  $$select public.report_content('profile', 'aaaaaaaa-0000-0000-0000-000000000001', 'spam')$$,
  'a stranger files a report'
);

select lives_ok(
  $$select public.report_content('profile', 'bbbbbbbb-0000-0000-0000-000000000002', 'spam')$$,
  'the stranger files a second report straight away'
);

select throws_ok(
  $$select count(*) from public.report_mails$$,
  '42501',
  null,
  'a stranger cannot read the mail log'
);

select tests.login_as('bbbbbbbb-0000-0000-0000-000000000002');

select throws_ok(
  $$select count(*) from public.report_mails$$,
  '42501',
  null,
  'a friend cannot read the mail log'
);

select tests.login_as('aaaaaaaa-0000-0000-0000-000000000001');

select throws_ok(
  $$select count(*) from public.report_mails$$,
  '42501',
  null,
  'the reported owner cannot read the mail log'
);

select tests.logout();

select is(
  (select count(*)::int from public.reports where reporter_id = 'cccccccc-0000-0000-0000-000000000003'),
  2,
  'both reports are stored'
);

select is(
  (select count(*)::int from public.report_mails where reporter_id = 'cccccccc-0000-0000-0000-000000000003'),
  1,
  'one reporter gets one mail within the hour'
);

select tests.login_as('dddddddd-0000-0000-0000-000000000004');
select count(*) from public.find_polare('test_cap_alice');
select lives_ok(
  $$select public.report_content('profile', 'aaaaaaaa-0000-0000-0000-000000000001', 'hat')$$,
  'a second reporter files a report'
);
select tests.logout();

select is(
  (select count(*)::int from public.report_mails),
  2,
  'another reporter gets their own mail'
);

select is(
  (
    select jsonb_array_length((convert_from(body, 'utf8')::jsonb) -> 'rolled_up')
    from net.http_request_queue
    where (convert_from(body, 'utf8')::jsonb) -> 'rolled_up' <> '[]'::jsonb
  ),
  1,
  'the mail payload lists the held report'
);

select is(
  (
    select (convert_from(body, 'utf8')::jsonb) -> 'rolled_up' ->> 0
    from net.http_request_queue
    where (convert_from(body, 'utf8')::jsonb) -> 'rolled_up' <> '[]'::jsonb
  )::uuid,
  (select r.id from public.reports r where r.reporter_id = 'cccccccc-0000-0000-0000-000000000003' and not exists (select 1 from public.report_mails m where m.report_id = r.id)),
  'the listed report is the one that was held'
);

select is(
  (select count(*)::int from public.reports where mailed_at is null),
  0,
  'the held report is rolled into the next mail'
);

insert into public.report_mails (report_id, reporter_id, sent_at)
select (select id from public.reports limit 1), 'cccccccc-0000-0000-0000-000000000003', now() - interval '2 hours'
from generate_series(1, 30);

select tests.login_as('eeeeeeee-0000-0000-0000-000000000005');
select count(*) from public.find_polare('test_cap_alice');
select lives_ok(
  $$select public.report_content('profile', 'aaaaaaaa-0000-0000-0000-000000000001', 'mobbning')$$,
  'a report over the daily cap is accepted'
);
select tests.logout();

select is(
  (select count(*)::int from public.report_mails where reporter_id = 'eeeeeeee-0000-0000-0000-000000000005'),
  0,
  'no mail is sent over the daily cap'
);

select is(
  (select count(*)::int from public.reports where reporter_id = 'eeeeeeee-0000-0000-0000-000000000005'),
  1,
  'the report is still stored over the daily cap'
);

select is(
  (select count(*)::int from public.reports where mailed_at is null),
  1,
  'it waits for the next mail'
);

select tests.logout();

update public.report_mails set sent_at = now() - interval '2 hours';
delete from public.report_mails where id in (select id from public.report_mails order by id limit 20);
update public.report_mails set sent_at = now() - interval '3 days'
where id in (select id from public.report_mails order by id limit 5);

select is(
  (select count(*)::int from public.report_mails where sent_at > now() - interval '1 day'),
  7,
  'the daily count is below the cap again'
);

select lives_ok($$select public.flush_report_mails()$$, 'the job runs over a held report');

select is(
  (select count(*)::int from public.reports where mailed_at is null),
  0,
  'the job mails a held report when the cap allows'
);

select is(
  (select count(*)::int from public.report_mails where sent_at < now() - interval '2 days'),
  0,
  'the job deletes mail log rows older than two days'
);

insert into public.report_mails (report_id, reporter_id)
select id, reporter_id from public.reports where reporter_id = 'cccccccc-0000-0000-0000-000000000003' limit 1;

select tests.login_as('cccccccc-0000-0000-0000-000000000003');
select count(*) from public.find_polare('test_cap_dave');
select lives_ok(
  $$select public.report_content('profile', 'dddddddd-0000-0000-0000-000000000004', 'hat')$$,
  'a report is held within the hour'
);
select tests.logout();

insert into public.report_mails (report_id, reporter_id, sent_at)
select (select id from public.reports limit 1), 'dddddddd-0000-0000-0000-000000000004', now() - interval '2 hours'
from generate_series(1, 30);
update public.report_mails set sent_at = now() - interval '2 hours' where reporter_id = 'cccccccc-0000-0000-0000-000000000003';
do $$ begin perform public.flush_report_mails(); end $$;

select is(
  (select count(*)::int from public.reports where mailed_at is null and reporter_id = 'cccccccc-0000-0000-0000-000000000003'),
  1,
  'the job does not mail while the daily cap is full'
);

select tests.login_anon();

select throws_ok(
  $$select public.send_report_mail(gen_random_uuid(), gen_random_uuid())$$,
  '42501',
  null,
  'a logged-out caller cannot run send_report_mail'
);

select throws_ok(
  $$select public.flush_report_mails()$$,
  '42501',
  null,
  'a logged-out caller cannot run flush_report_mails'
);

select throws_ok(
  $$select public.notify_report()$$,
  '42501',
  null,
  'a logged-out caller cannot run notify_report'
);

select tests.login_as('cccccccc-0000-0000-0000-000000000003');

select throws_ok(
  $$select public.send_report_mail(gen_random_uuid(), gen_random_uuid())$$,
  '42501',
  null,
  'a signed-in user cannot run send_report_mail'
);

select throws_ok(
  $$select public.flush_report_mails()$$,
  '42501',
  null,
  'a signed-in user cannot run flush_report_mails'
);

select throws_ok(
  $$select public.notify_report()$$,
  '42501',
  null,
  'a signed-in user cannot run notify_report'
);

select tests.logout();

select tests.login_anon();
select throws_ok(
  $$select public.release_report_mail(array[gen_random_uuid()])$$,
  '42501', null, 'a logged-out caller cannot run release_report_mail'
);

select tests.login_as('cccccccc-0000-0000-0000-000000000003');
select throws_ok(
  $$select public.release_report_mail(array[gen_random_uuid()])$$,
  '42501', null, 'a stranger cannot run release_report_mail'
);

select tests.login_as('bbbbbbbb-0000-0000-0000-000000000002');
select throws_ok(
  $$select public.release_report_mail(array[gen_random_uuid()])$$,
  '42501', null, 'a friend cannot run release_report_mail'
);

select tests.login_as('aaaaaaaa-0000-0000-0000-000000000001');
select throws_ok(
  $$select public.release_report_mail(array[gen_random_uuid()])$$,
  '42501', null, 'the reported owner cannot run release_report_mail'
);

select tests.logout();
delete from public.report_mails;
update public.reports set mailed_at = now();

select tests.login_as('bbbbbbbb-0000-0000-0000-000000000002');
select count(*) from public.find_polare('test_cap_carol');
select lives_ok(
  $$select public.report_content('profile', 'cccccccc-0000-0000-0000-000000000003', 'hot')$$,
  'a report is filed and its mail goes out'
);
select tests.logout();

select is(
  (select count(*)::int from public.report_mails where reporter_id = 'bbbbbbbb-0000-0000-0000-000000000002'),
  1,
  'the mail is logged'
);

select tests.login_service();
select lives_ok(
  $$select public.release_report_mail(array(select id from public.reports where reporter_id = 'bbbbbbbb-0000-0000-0000-000000000002'))$$,
  'the function hands back a mail that could not be sent'
);
select tests.logout();

select is(
  (select count(*)::int from public.reports where mailed_at is null),
  1,
  'the report waits for the next mail again'
);

select is(
  (select count(*)::int from public.report_mails),
  0,
  'the failed mail does not count against the caps'
);

select lives_ok($$select public.flush_report_mails()$$, 'the job runs after a failed mail');

select is(
  (select count(*)::int from public.reports where mailed_at is null),
  0,
  'the job sends the report again'
);

select * from finish();

rollback;
