begin;

select plan(13);

select tests.create_user('aaaaaaaa-0000-0000-0000-000000000001', 'test_cap_sender', 'CapSender');
select tests.create_user('bbbbbbbb-0000-0000-0000-000000000002', 'test_cap_incoming', 'CapIncoming');
select tests.create_user('cccccccc-0000-0000-0000-000000000003', 'test_cap_stranger', 'CapStranger');
select tests.create_user('dddddddd-0000-0000-0000-000000000004', 'test_cap_friend', 'CapFriend');

select tests.create_user(
  (lpad(to_hex(268435456 + i), 8, '0') || '-0000-0000-0000-000000000000')::uuid,
  'test_cap_t' || i,
  'CapTarget' || i
) from generate_series(1, 22) as i;

insert into public.friendships (requester_id, addressee_id, status) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000004', 'accepted'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'pending');

insert into public.conversations (id, is_group) values ('f0000000-0000-0000-0000-0000000000a1', true);
insert into public.conversation_members (conversation_id, user_id, role) values
  ('f0000000-0000-0000-0000-0000000000a1', 'dddddddd-0000-0000-0000-000000000004', 'admin'),
  ('f0000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-0000-0000-0000-000000000001', 'member');

select tests.login_anon();

select throws_ok(
  format('select public.send_friend_request(%L)', 'cccccccc-0000-0000-0000-000000000003'),
  '42501',
  null,
  'logged out cannot send a friend request'
);

select tests.login_as('aaaaaaaa-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from generate_series(1, 20) as i
   where (public.send_friend_request((lpad(to_hex(268435456 + i), 8, '0') || '-0000-0000-0000-000000000000')::uuid)).id is not null),
  20,
  'the owner can send 20 new requests'
);

select throws_ok(
  format('select public.send_friend_request(%L)', lpad(to_hex(268435456 + 21), 8, '0') || '-0000-0000-0000-000000000000'),
  'Du har skickat många förfrågningar. Vänta en stund och testa igen.',
  'the 21st new request is refused with the Swedish limit text'
);

select is(
  (select count(*)::int from public.friendships
   where requester_id = 'aaaaaaaa-0000-0000-0000-000000000001' and status = 'pending'),
  20,
  'the refused request was not stored'
);

select is(
  ((public.send_friend_request('bbbbbbbb-0000-0000-0000-000000000002')).status)::text,
  'accepted',
  'accepting an incoming request by sending one back is not blocked by the cap'
);

select throws_ok(
  format('select public.send_friend_request(%L)', 'dddddddd-0000-0000-0000-000000000004'),
  'Ni är redan polare.',
  'a friend is told they are already polare, not counted against the cap'
);

select throws_ok(
  format('select public.send_friend_request(%L)', 'aaaaaaaa-0000-0000-0000-000000000001'),
  'Du kan inte lägga till dig själv som polare.',
  'a request to yourself says polare'
);

select throws_ok(
  format('select public.send_friend_request(%L)', lpad(to_hex(268435456 + 1), 8, '0') || '-0000-0000-0000-000000000000'),
  'Förfrågan är redan skickad.',
  'a repeated request says förfrågan is already sent'
);

select tests.login_as('cccccccc-0000-0000-0000-000000000003');

select is(
  ((public.send_friend_request('aaaaaaaa-0000-0000-0000-000000000001')).status)::text,
  'pending',
  'a stranger has their own count and can still send a request'
);

select tests.login_as('bbbbbbbb-0000-0000-0000-000000000002');

select throws_ok(
  format('select public.respond_to_friend_request(%L, true)', '00000000-0000-0000-0000-000000000009'),
  'Förfrågan hittades inte.',
  'an unknown request says förfrågan was not found'
);

select tests.login_as('dddddddd-0000-0000-0000-000000000004');

select throws_ok(
  format('select public.create_conversation(%L::uuid[])', array['cccccccc-0000-0000-0000-000000000003']),
  'Du kan bara chatta med dina polare.',
  'chatting with a non-friend says polare'
);

select throws_ok(
  format('select public.add_conversation_members(%L, %L::uuid[])', 'f0000000-0000-0000-0000-0000000000a1', array['aaaaaaaa-0000-0000-0000-000000000001']),
  'Välj minst en polare som inte redan är med.',
  'adding nobody new says polare'
);

select throws_ok(
  format('select public.add_conversation_members(%L, %L::uuid[])', 'f0000000-0000-0000-0000-0000000000a1', array['cccccccc-0000-0000-0000-000000000003']),
  'Du kan bara lägga till dina polare.',
  'adding a non-friend says polare'
);

select * from finish();
rollback;
