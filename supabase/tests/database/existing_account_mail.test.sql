begin;

select plan(9);

select tests.create_user('aaaaaaaa-0000-0000-0000-00000000a001', 'test-eam-owner', 'Owner');
select tests.create_user('bbbbbbbb-0000-0000-0000-00000000b001', 'test-eam-stranger', 'Stranger');
select tests.create_user('cccccccc-0000-0000-0000-00000000c001', 'test-eam-friend', 'Friend');
select tests.create_user('dddddddd-0000-0000-0000-00000000d001', 'test-eam-waiting', 'Waiting');

update auth.users set email = 'owner@example.com', email_confirmed_at = now()
  where id = 'aaaaaaaa-0000-0000-0000-00000000a001';
update auth.users set email = 'waiting@example.com', email_confirmed_at = null
  where id = 'dddddddd-0000-0000-0000-00000000d001';

insert into public.friendships (requester_id, addressee_id, status, blocked_by) values
  ('aaaaaaaa-0000-0000-0000-00000000a001', 'cccccccc-0000-0000-0000-00000000c001', 'accepted', null);

select tests.login_anon();
select throws_ok(
  $$select public.claim_existing_account_mail('owner@example.com')$$,
  '42501', null, 'a logged-out caller cannot ask whether an email has an account'
);

select tests.login_as('bbbbbbbb-0000-0000-0000-00000000b001');
select throws_ok(
  $$select public.claim_existing_account_mail('owner@example.com')$$,
  '42501', null, 'a stranger cannot ask whether an email has an account'
);

select tests.login_as('cccccccc-0000-0000-0000-00000000c001');
select throws_ok(
  $$select public.claim_existing_account_mail('owner@example.com')$$,
  '42501', null, 'a friend cannot ask whether an email has an account'
);

select tests.login_as('aaaaaaaa-0000-0000-0000-00000000a001');
select throws_ok(
  $$select public.claim_existing_account_mail('owner@example.com')$$,
  '42501', null, 'the owner cannot ask either'
);

select tests.login_service();
select is(public.claim_existing_account_mail('new@example.com'), false, 'a new email gets no mail');
select is(public.claim_existing_account_mail('waiting@example.com'), false, 'an unconfirmed account gets no mail');
select is(public.claim_existing_account_mail(' Owner@Example.com '), true, 'a known email gets the mail, case and spaces ignored');
select is(public.claim_existing_account_mail('owner@example.com'), false, 'a second try within ten minutes sends no second mail');
select is(public.claim_existing_account_mail(''), false, 'an empty email gets no mail');

select * from finish();
rollback;
