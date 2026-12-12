alter table public.posts
  add constraint posts_image_in_own_folder
  check (image_url is null or split_part(image_url, '/', 1) = author_id::text);

alter table public.spot_photos
  add constraint spot_photos_path_by_author
  check (
    split_part(path, '/', 1) = spot_id::text
    and split_part(path, '/', 2) like author_id::text || '-%'
  );
