update storage.buckets set public = false where id = 'avatars';

update public.profiles
set avatar_url = case
  when avatar_url ~ '/object/public/avatars/[^?]+'
    then regexp_replace(avatar_url, '^.*/object/public/avatars/([^?]+).*$', '\1')
  else null
end
where avatar_url is not null;

update public.profiles
set avatar_url = null
where avatar_url is not null and split_part(avatar_url, '/', 1) <> id::text;

alter table public.profiles
  add constraint profiles_avatar_in_own_folder
  check (avatar_url is null or split_part(avatar_url, '/', 1) = id::text);

create index profiles_avatar_url_idx on public.profiles (avatar_url) where avatar_url is not null;

create policy "logged-in users read current avatars"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'avatars'
    and exists (select 1 from public.profiles p where p.avatar_url = storage.objects.name)
  );
