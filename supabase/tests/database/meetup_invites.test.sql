begin;

select plan(21);

select tests.create_user('a1000000-0000-0000-0000-000000000001', 'test_inv_alice', 'Alice');
select tests.create_user('b1000000-0000-0000-0000-000000000002', 'test_inv_bob', 'Bob');
select tests.create_user('c1000000-0000-0000-0000-000000000003', 'test_inv_carol', 'Carol');
select tests.create_user('d1000000-0000-0000-0000-000000000004', 'test_inv_dave', 'Dave');
select tests.create_user('e1000000-0000-0000-0000-000000000005', 'test_inv_erin', 'Erin');

insert into public.friendships (requester_id, addressee_id, status) values
  ('a1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000003', 'accepted'),
  ('a1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000004', 'accepted'),
  ('c1000000-0000-0000-0000-000000000003', 'e1000000-0000-0000-0000-000000000005', 'accepted');

insert into public.meetups (id, creator_id, title, vibe, lat, lng, starts_at) values
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', 'Macken', 'hang', 59.3, 18.1, now() + interval '2 hours'),
  ('f1000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000003', 'Carols häng', 'hang', 59.3, 18.1, now() + interval '2 hours');

select tests.login_anon();

select throws_ok(
  $$select count(*) from public.meetup_invites$$,
  '42501',
  null,
  'a logged-out caller reads no invites'
);

select throws_ok(
  $$select public.invite_to_meetup('f1000000-0000-0000-0000-000000000001', array['c1000000-0000-0000-0000-000000000003']::uuid[])$$,
  '42501',
  null,
  'a logged-out caller cannot invite'
);

select tests.login_as('b1000000-0000-0000-0000-000000000002');

select throws_ok(
  $$select public.invite_to_meetup('f1000000-0000-0000-0000-000000000001', array['c1000000-0000-0000-0000-000000000003']::uuid[])$$,
  'Hänget hittades inte.',
  'a stranger cannot invite to someone else''s meetup'
);

select throws_ok(
  $$insert into public.meetup_invites (meetup_id, invitee_id, inviter_id) values ('f1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002')$$,
  '42501',
  null,
  'nobody can write invites directly'
);

select tests.login_as('a1000000-0000-0000-0000-000000000001');

select throws_ok(
  $$select public.invite_to_meetup('f1000000-0000-0000-0000-000000000001', array['b1000000-0000-0000-0000-000000000002']::uuid[])$$,
  'Du kan bara bjuda in dina polare.',
  'the maker cannot invite a stranger'
);

select throws_ok(
  $$select public.invite_to_meetup('f1000000-0000-0000-0000-000000000001', array['a1000000-0000-0000-0000-000000000001']::uuid[])$$,
  'Du kan inte bjuda in dig själv.',
  'the maker cannot invite themself'
);

select is(
  public.invite_to_meetup('f1000000-0000-0000-0000-000000000001', array['c1000000-0000-0000-0000-000000000003', 'd1000000-0000-0000-0000-000000000004']::uuid[]),
  2,
  'the maker invites two friends'
);

select is(
  public.invite_to_meetup('f1000000-0000-0000-0000-000000000001', array['c1000000-0000-0000-0000-000000000003']::uuid[]),
  0,
  'inviting the same friend again adds nothing'
);

select is(
  (select count(*)::int from public.meetup_invites where meetup_id = 'f1000000-0000-0000-0000-000000000001'),
  2,
  'the maker sees both invites'
);

select tests.login_as('c1000000-0000-0000-0000-000000000003');

select is(
  (select count(*)::int from public.meetup_invites),
  1,
  'an invited friend sees only their own invite'
);

select public.answer_meetup_invite('f1000000-0000-0000-0000-000000000001', true);

select is(
  (select status from public.meetup_invites where invitee_id = 'c1000000-0000-0000-0000-000000000003'),
  'going',
  'accepting sets the invite to going'
);

select is(
  (select count(*)::int from public.meetup_interests
   where meetup_id = 'f1000000-0000-0000-0000-000000000001' and user_id = 'c1000000-0000-0000-0000-000000000003'),
  1,
  'accepting adds the friend to the interested'
);

select throws_ok(
  $$select public.answer_meetup_invite('f1000000-0000-0000-0000-000000000002', true)$$,
  'Inbjudan hittades inte.',
  'answering without an invite fails'
);

select tests.login_as('d1000000-0000-0000-0000-000000000004');

select public.answer_meetup_invite('f1000000-0000-0000-0000-000000000001', false);

select is(
  (select status from public.meetup_invites where invitee_id = 'd1000000-0000-0000-0000-000000000004'),
  'declined',
  'the invitee sees their own declined invite'
);

select tests.login_as('a1000000-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.meetup_invites where status = 'declined'),
  0,
  'the maker never sees a declined invite'
);

select is(
  (select count(*)::int from public.meetup_invites where status = 'going'),
  1,
  'the maker sees who is going'
);

select tests.login_as('e1000000-0000-0000-0000-000000000005');

select is(
  (select count(*)::int from public.meetup_invites),
  0,
  'a friend of a friend sees no invites'
);

select tests.login_as('c1000000-0000-0000-0000-000000000003');

select is(
  public.invite_to_meetup('f1000000-0000-0000-0000-000000000002', array['e1000000-0000-0000-0000-000000000005']::uuid[]),
  1,
  'a friend can be invited to the maker''s own meetup'
);

select tests.logout();

update public.friendships
  set status = 'blocked', blocked_by = 'c1000000-0000-0000-0000-000000000003'
  where requester_id = 'c1000000-0000-0000-0000-000000000003' and addressee_id = 'e1000000-0000-0000-0000-000000000005';

select tests.login_as('c1000000-0000-0000-0000-000000000003');

select throws_ok(
  $$select public.invite_to_meetup('f1000000-0000-0000-0000-000000000002', array['e1000000-0000-0000-0000-000000000005']::uuid[])$$,
  'Du kan bara bjuda in dina polare.',
  'a blocked person cannot be invited'
);

select tests.logout();

insert into public.meetups (id, creator_id, title, vibe, lat, lng, starts_at) values
  ('f1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000001', 'Stort häng', 'hang', 59.3, 18.1, now() + interval '2 hours');

select tests.create_user(('b2' || lpad(to_hex(g), 6, '0') || '-0000-0000-0000-000000000000')::uuid, 'test_inv_bulk_' || g, 'Bulk ' || g)
from generate_series(1, 20) g;

insert into public.friendships (requester_id, addressee_id, status)
select 'a1000000-0000-0000-0000-000000000001', ('b2' || lpad(to_hex(g), 6, '0') || '-0000-0000-0000-000000000000')::uuid, 'accepted'
from generate_series(1, 20) g;

select tests.login_as('a1000000-0000-0000-0000-000000000001');

select is(
  public.invite_to_meetup('f1000000-0000-0000-0000-000000000003', (select array_agg(('b2' || lpad(to_hex(g), 6, '0') || '-0000-0000-0000-000000000000')::uuid) from generate_series(1, 20) g)),
  20,
  'the maker can invite twenty friends'
);

select throws_ok(
  $$select public.invite_to_meetup('f1000000-0000-0000-0000-000000000003', array['c1000000-0000-0000-0000-000000000003']::uuid[])$$,
  'Du kan bjuda in högst 20 polare till ett häng.',
  'the twenty-first invite is refused'
);

select * from finish();
rollback;
