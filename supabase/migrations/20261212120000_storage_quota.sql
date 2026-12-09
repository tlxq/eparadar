create function public.storage_upload_allowed(p_bucket text, p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me text := (select auth.uid())::text;
  max_files int;
  used_files int;
  used_bytes bigint;
begin
  if me is null then
    return false;
  end if;

  if lower(coalesce(storage.extension(p_name), '')) not in ('jpg', 'jpeg', 'png', 'webp') then
    return false;
  end if;

  max_files := case p_bucket
    when 'avatars' then 10
    when 'group-avatars' then 10
    when 'car-photos' then 20
    when 'spot-photos' then 30
    when 'post-images' then 30
    when 'chat-images' then 100
    else 0
  end;

  select count(*) filter (
           where bucket_id = p_bucket
             and name <> p_name
             and (p_bucket in ('avatars', 'group-avatars') or created_at > now() - interval '24 hours')
         ),
         coalesce(sum(coalesce((metadata ->> 'size')::bigint, 0)) filter (where not (bucket_id = p_bucket and name = p_name)), 0)
    into used_files, used_bytes
    from storage.objects
   where owner_id = me;

  return used_files < max_files and used_bytes < 500 * 1024 * 1024;
end;
$$;

revoke execute on function public.storage_upload_allowed(text, text) from public, anon;
grant execute on function public.storage_upload_allowed(text, text) to authenticated;

alter policy "users upload their own avatar" on storage.objects
  with check (bucket_id = 'avatars' and public.owns_storage_folder(name) and public.storage_upload_allowed(bucket_id, name));
alter policy "users upload their own car photos" on storage.objects
  with check (bucket_id = 'car-photos' and public.owns_storage_folder(name) and public.storage_upload_allowed(bucket_id, name));
alter policy "users upload their own post images" on storage.objects
  with check (bucket_id = 'post-images' and public.owns_storage_folder(name) and public.storage_upload_allowed(bucket_id, name));
alter policy "members upload avatars to their groups" on storage.objects
  with check (bucket_id = 'group-avatars' and is_group_member(((storage.foldername(name))[1])::uuid, (select auth.uid())) and public.storage_upload_allowed(bucket_id, name));
alter policy "members upload chat images to their conversations" on storage.objects
  with check (bucket_id = 'chat-images' and is_conversation_member(((storage.foldername(name))[1])::uuid, (select auth.uid())) and public.storage_upload_allowed(bucket_id, name));
alter policy "people upload their own photos to Raggställen they can see" on storage.objects
  with check (
    bucket_id = 'spot-photos'
    and storage.filename(name) like (select auth.uid())::text || '-%'
    and exists (select 1 from public.spots s where s.id::text = (storage.foldername(objects.name))[1] and s.kind = 'ragg')
    and public.storage_upload_allowed(bucket_id, name)
  );
