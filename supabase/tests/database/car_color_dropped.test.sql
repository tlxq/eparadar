begin;

select plan(10);

select tests.create_user('d3000001-0000-0000-0000-000000000001', 'test_cc_owner', 'CcOwner');
select tests.create_user('e3000002-0000-0000-0000-000000000001', 'test_cc_friend', 'CcFriend');
select tests.create_user('f3000003-0000-0000-0000-000000000001', 'test_cc_stranger', 'CcStranger');

insert into public.friendships (requester_id, addressee_id, status) values
  ('d3000001-0000-0000-0000-000000000001', 'e3000002-0000-0000-0000-000000000001', 'accepted');

insert into public.cars (owner_id, make, model, nickname) values
  ('d3000001-0000-0000-0000-000000000001', 'Volvo', '740', 'CcCar');

select hasnt_column('public', 'cars', 'color', 'cars has no color column');

select tests.login_anon();

select throws_ok(
  $$ select count(*) from public.cars $$,
  '42501',
  null,
  'logged out cannot read cars'
);

select tests.login_as('f3000003-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.cars where nickname = 'CcCar'),
  0,
  'a stranger cannot see the car'
);

select tests.login_as('e3000002-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.cars where nickname = 'CcCar'),
  1,
  'a friend sees the car'
);

select throws_ok(
  $$ select color from public.cars $$,
  '42703',
  null,
  'a friend cannot select a color'
);

select tests.login_as('d3000001-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.cars where nickname = 'CcCar'),
  1,
  'the owner sees the car'
);

select lives_ok(
  $$ update public.cars set model = '745' where nickname = 'CcCar' $$,
  'the owner can still update the car'
);

select lives_ok(
  $$ insert into public.cars (owner_id, make, model) values ('d3000001-0000-0000-0000-000000000001', 'Saab', '900') $$,
  'the owner can still add a car'
);

select throws_ok(
  $$ insert into public.cars (owner_id, make, model, color) values ('d3000001-0000-0000-0000-000000000001', 'Saab', '900', 'rod') $$,
  '42703',
  null,
  'the owner cannot write a color'
);

select ok(
  not (public.export_my_data() -> 'cars' -> 0 ? 'color'),
  'the data export has no color'
);

select * from finish();

rollback;
