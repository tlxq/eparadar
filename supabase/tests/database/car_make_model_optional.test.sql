begin;

select plan(9);

select tests.create_user('c3000001-0000-0000-0000-000000000001', 'test_cm_owner', 'CmOwner');
select tests.create_user('c3000002-0000-0000-0000-000000000001', 'test_cm_friend', 'CmFriend');
select tests.create_user('c3000003-0000-0000-0000-000000000001', 'test_cm_stranger', 'CmStranger');

insert into public.friendships (requester_id, addressee_id, status) values
  ('c3000001-0000-0000-0000-000000000001', 'c3000002-0000-0000-0000-000000000001', 'accepted');

select tests.login_as('c3000001-0000-0000-0000-000000000001');

select lives_ok(
  $$ insert into public.cars (owner_id, photo_url)
     values ('c3000001-0000-0000-0000-000000000001', 'c3000001-0000-0000-0000-000000000001/car.jpg') $$,
  'the owner can add a car with only a photo'
);

select throws_ok(
  $$ insert into public.cars (owner_id, make, model)
     values ('c3000001-0000-0000-0000-000000000001', '   ', 'X') $$,
  '23514',
  null,
  'a blank make is still refused'
);

select throws_ok(
  $$ insert into public.cars (owner_id, make, model)
     values ('c3000001-0000-0000-0000-000000000001', 'Volvo', repeat('x', 41)) $$,
  '23514',
  null,
  'a model over 40 characters is still refused'
);

select is(
  (select count(*)::int from public.cars where owner_id = 'c3000001-0000-0000-0000-000000000001' and make is null and model is null),
  1,
  'the owner reads the car without make and model'
);

select tests.login_as('c3000002-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.cars where owner_id = 'c3000001-0000-0000-0000-000000000001'),
  1,
  'a friend reads the car'
);

select tests.login_as('c3000003-0000-0000-0000-000000000001');

select is(
  (select count(*)::int from public.cars where owner_id = 'c3000001-0000-0000-0000-000000000001'),
  0,
  'a stranger cannot read the car'
);

select throws_ok(
  $$ insert into public.cars (owner_id) values ('c3000001-0000-0000-0000-000000000001') $$,
  '42501',
  null,
  'a stranger cannot add a car for someone else'
);

select tests.login_anon();

select throws_ok(
  $$ select count(*) from public.cars $$,
  '42501',
  null,
  'logged out cannot read cars'
);

select throws_ok(
  $$ insert into public.cars (owner_id) values ('c3000001-0000-0000-0000-000000000001') $$,
  '42501',
  null,
  'logged out cannot add a car'
);

select * from finish();
rollback;
