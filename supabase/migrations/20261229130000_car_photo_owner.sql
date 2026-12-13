alter table public.cars
  add constraint cars_photo_in_own_folder
  check (
    photo_url is null
    or split_part(regexp_replace(split_part(photo_url, '?', 1), '^.*/object/(public|sign)/car-photos/', ''), '/', 1) = owner_id::text
  ) not valid;
